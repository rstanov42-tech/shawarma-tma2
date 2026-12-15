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

/** Загружает заказ и его позиции. null — заказа нет. */
export async function loadOrder(id: number): Promise<OrderDto | null> {
	const [order] = await sql`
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
	if (!order) return null

	const itemRows = await sql`
		select item_id as "itemId", name, price, qty
		from order_items
		where order_id = ${id}
		order by id
	`

	const items: OrderItemDto[] = itemRows.map(item => ({
		itemId: item.itemId,
		name: item.name,
		price: item.price,
		qty: item.qty,
	}))

	return {
		id: order.id,
		tgUserId: order.tgUserId,
		customerName: order.customerName,
		phone: order.phone,
		deliveryType: order.deliveryType,
		address: order.address,
		comment: order.comment,
		status: order.status,
		total: order.total,
		notifyError: order.notifyError,
		createdAt: order.createdAt,
		updatedAt: order.updatedAt,
		items,
	}
}
