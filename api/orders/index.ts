import { authenticate } from '../../server/auth.js'
import { sql } from '../../server/db.js'
import { HttpError, readJson, withError } from '../../server/http.js'
import { listOrders, loadOrder } from '../../server/orders.js'
import type { DeliveryType } from '../../server/orders.js'
import { notifyNewOrder } from '../../server/telegram.js'

interface RequestedItem {
	itemId: number
	qty: number
}

interface MenuRow {
	id: number
	name: string
	price: number
	isAvailable: boolean
	isHidden: boolean
	categoryHidden: boolean
}

function requiredText(value: unknown, label: string, max: number): string {
	if (typeof value !== 'string') {
		throw new HttpError(400, `Укажите ${label}`)
	}
	const text = value.trim()
	if (text.length === 0) throw new HttpError(400, `Укажите ${label}`)
	if (text.length > max) {
		throw new HttpError(400, `Поле «${label}» слишком длинное`)
	}
	return text
}

function optionalText(value: unknown, label: string, max: number): string {
	if (value === undefined || value === null) return ''
	if (typeof value !== 'string') {
		throw new HttpError(400, `Поле «${label}» должно быть строкой`)
	}
	const text = value.trim()
	if (text.length > max) {
		throw new HttpError(400, `Поле «${label}» слишком длинное`)
	}
	return text
}

function parseDeliveryType(value: unknown): DeliveryType {
	if (value === 'delivery' || value === 'pickup') return value
	throw new HttpError(400, 'Выберите способ получения: доставка или самовывоз')
}

function parseItems(value: unknown): RequestedItem[] {
	if (!Array.isArray(value) || value.length === 0) {
		throw new HttpError(400, 'Корзина пуста')
	}
	if (value.length > 50) {
		throw new HttpError(400, 'Слишком много позиций в заказе')
	}

	const quantities = new Map<number, number>()
	for (const raw of value) {
		if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) {
			throw new HttpError(400, 'Некорректный состав заказа')
		}
		const entry = raw as Record<string, unknown>
		const itemId = entry.itemId
		const qty = entry.qty
		if (
			typeof itemId !== 'number' ||
			!Number.isSafeInteger(itemId) ||
			itemId <= 0 ||
			typeof qty !== 'number' ||
			!Number.isSafeInteger(qty) ||
			qty < 1 ||
			qty > 50
		) {
			throw new HttpError(400, 'Некорректный состав заказа')
		}
		const next = (quantities.get(itemId) ?? 0) + qty
		if (next > 50) {
			throw new HttpError(400, 'Слишком большое количество одного блюда')
		}
		quantities.set(itemId, next)
	}

	let totalQty = 0
	for (const qty of quantities.values()) totalQty += qty
	if (totalQty > 100) {
		throw new HttpError(400, 'Слишком много блюд в заказе')
	}

	return [...quantities].map(([itemId, qty]) => ({ itemId, qty }))
}

export const POST = withError(async req => {
	const user = authenticate(req)
	const body = await readJson(req)

	const customerName = requiredText(body.customerName, 'имя', 100)
	const phone = requiredText(body.phone, 'телефон', 30)
	const digits = phone.replace(/\D/g, '')
	if (digits.length < 10 || digits.length > 15) {
		throw new HttpError(400, 'Укажите корректный номер телефона')
	}

	const deliveryType = parseDeliveryType(body.deliveryType)
	const rawAddress = optionalText(body.address, 'Адрес', 300)
	if (deliveryType === 'delivery' && rawAddress.length < 3) {
		throw new HttpError(400, 'Укажите адрес доставки')
	}
	const address = deliveryType === 'delivery' ? rawAddress : null

	const comment = optionalText(body.comment, 'Комментарий', 500)
	const requested = parseItems(body.items)

	const itemIds = requested.map(item => item.itemId)
	const rows = await sql`
		select
			mi.id,
			mi.name,
			mi.price,
			mi.is_available as "isAvailable",
			mi.is_hidden as "isHidden",
			c.is_hidden as "categoryHidden"
		from menu_items mi
		join categories c on c.id = mi.category_id
		where mi.id = any(${itemIds}::int[])
	`

	const menu = new Map<number, MenuRow>()
	for (const row of rows) {
		const item: MenuRow = {
			id: row.id,
			name: row.name,
			price: row.price,
			isAvailable: row.isAvailable,
			isHidden: row.isHidden,
			categoryHidden: row.categoryHidden,
		}
		menu.set(item.id, item)
	}

	// Цены, названия и доступность берём только из базы.
	const lines = requested.map(({ itemId, qty }) => {
		const item = menu.get(itemId)
		if (!item) throw new HttpError(400, 'В заказе есть неизвестное блюдо')
		if (!item.isAvailable || item.isHidden || item.categoryHidden) {
			throw new HttpError(409, `Блюдо «${item.name}» сейчас недоступно`)
		}
		return { ...item, qty }
	})

	const total = lines.reduce((sum, line) => sum + line.price * line.qty, 0)
	const ids = lines.map(line => line.id)
	const names = lines.map(line => line.name)
	const prices = lines.map(line => line.price)
	const quantities = lines.map(line => line.qty)

	// Один SQL-запрос: заказ и его позиции вставляются атомарно.
	const [created] = await sql`
		with new_order as (
			insert into orders (
				tg_user_id, customer_name, phone, delivery_type, address, comment, total
			)
			values (
				${user.id}, ${customerName}, ${phone}, ${deliveryType}, ${address}, ${comment}, ${total}
			)
			returning id
		),
		new_items as (
			insert into order_items (order_id, item_id, name, price, qty)
			select new_order.id, line.item_id, line.name, line.price, line.qty
			from new_order
			cross join unnest(
				${ids}::int[],
				${names}::text[],
				${prices}::int[],
				${quantities}::int[]
			) as line(item_id, name, price, qty)
			returning order_id
		)
		select new_order.id
		from new_order
		join new_items on new_items.order_id = new_order.id
		limit 1
	`

	const orderId = created?.id
	if (typeof orderId !== 'number') {
		throw new Error('Не удалось получить id созданного заказа')
	}

	const order = await loadOrder(orderId)
	if (!order) throw new Error('Не удалось загрузить созданный заказ')

	await notifyNewOrder(order)

	return Response.json({ order }, { status: 201 })
})
export const GET = withError(async req => {
	const user = authenticate(req)
	const url = new URL(req.url)
	const scope = url.searchParams.get('scope') ?? 'my'

	if (scope !== 'my' && scope !== 'all') {
		throw new HttpError(400, 'Неизвестный scope')
	}
	if (scope === 'all' && !user.isAdmin) {
		throw new HttpError(403, 'Доступ только для оператора')
	}

	const orders = await listOrders(
		scope === 'all' ? null : user.id,
		scope === 'all' ? 100 : 50,
	)

	return Response.json({ orders })
})
