import { sql } from './db.js'

export type DeliveryType = 'delivery' | 'pickup'

export type OrderStatus =
	| 'new'
	| 'accepted'
	| 'cooking'
	| 'delivering'
	| 'done'
	| 'cancelled'

export const ORDER_STATUSES: readonly OrderStatus[] = [
	'new',
	'accepted',
	'cooking',
	'delivering',
	'done',
	'cancelled',
]

export interface OrderItemDto {
	itemId: number
	name: string
	price: number
	qty: number
}

export interface OrderDto {
	id: number
	tgUserId: string
	customerName: string
	phone: string
	deliveryType: DeliveryType
	address: string | null
	comment: string
	status: OrderStatus
	total: number
	notifyError: string | null
	createdAt: string
	updatedAt: string
	items: OrderItemDto[]
}

type OrderBase = Omit<OrderDto, 'items'>

function toIsoString(value: unknown): string {
	if (value instanceof Date) return value.toISOString()
	if (typeof value === 'string') return value
	return new Date(String(value)).toISOString()
}

function toOrderBase(row: Record<string, unknown>): OrderBase {
	const status: OrderStatus = ORDER_STATUSES.includes(row.status as OrderStatus)
		? (row.status as OrderStatus)
		: 'new'

	return {
		id: Number(row.id),
		tgUserId: String(row.tgUserId),
		customerName: String(row.customerName),
		phone: String(row.phone),
		deliveryType: row.deliveryType === 'pickup' ? 'pickup' : 'delivery',
		address: typeof row.address === 'string' ? row.address : null,
		comment: typeof row.comment === 'string' ? row.comment : '',
		status,
		total: Number(row.total),
		notifyError: typeof row.notifyError === 'string' ? row.notifyError : null,
		createdAt: toIsoString(row.createdAt),
		updatedAt: toIsoString(row.updatedAt),
	}
}

async function loadItems(
	orderIds: number[],
): Promise<Map<number, OrderItemDto[]>> {
	const result = new Map<number, OrderItemDto[]>()
	if (orderIds.length === 0) return result

	const rows = await sql`
		select order_id as "orderId", item_id as "itemId", name, price, qty
		from order_items
		where order_id = any(${orderIds}::int[])
		order by id
	`

	for (const row of rows) {
		const orderId = Number(row.orderId)
		const list = result.get(orderId) ?? []
		list.push({
			itemId: Number(row.itemId),
			name: String(row.name),
			price: Number(row.price),
			qty: Number(row.qty),
		})
		result.set(orderId, list)
	}

	return result
}

/** Загружает заказ и его позиции. null — заказа нет. */
export async function loadOrder(id: number): Promise<OrderDto | null> {
	const [row] = await sql`
		select
			id,
			tg_user_id::text as "tgUserId",
			customer_name as "customerName",
			phone,
			delivery_type as "deliveryType",
			address,
			comment,
			status,
			total,
			notify_error as "notifyError",
			created_at as "createdAt",
			updated_at as "updatedAt"
		from orders
		where id = ${id}
	`
	if (!row) return null

	const items = await loadItems([id])
	return { ...toOrderBase(row), items: items.get(id) ?? [] }
}

/**
 * Список заказов: userId === null — все заказы (только для админских API).
 * Сортировка: новые сверху.
 */
export async function listOrders(
	userId: number | null,
	limit = 50,
): Promise<OrderDto[]> {
	const safeLimit = Math.min(Math.max(Math.trunc(limit), 1), 100)

	const rows =
		userId === null
			? await sql`
					select
						id,
						tg_user_id::text as "tgUserId",
						customer_name as "customerName",
						phone,
						delivery_type as "deliveryType",
						address,
						comment,
						status,
						total,
						notify_error as "notifyError",
						created_at as "createdAt",
						updated_at as "updatedAt"
					from orders
					order by created_at desc, id desc
					limit ${safeLimit}
				`
			: await sql`
					select
						id,
						tg_user_id::text as "tgUserId",
						customer_name as "customerName",
						phone,
						delivery_type as "deliveryType",
						address,
						comment,
						status,
						total,
						notify_error as "notifyError",
						created_at as "createdAt",
						updated_at as "updatedAt"
					from orders
					where tg_user_id = ${userId}
					order by created_at desc, id desc
					limit ${safeLimit}
				`

	if (rows.length === 0) return []

	const items = await loadItems(rows.map(row => Number(row.id)))

	return rows.map(row => {
		const base = toOrderBase(row)
		return { ...base, items: items.get(base.id) ?? [] }
	})
}
