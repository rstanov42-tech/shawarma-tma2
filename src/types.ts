export type DeliveryType = 'delivery' | 'pickup'

export type OrderStatus =
	| 'new'
	| 'accepted'
	| 'cooking'
	| 'delivering'
	| 'done'
	| 'cancelled'

export interface User {
	id: number
	firstName: string
	isAdmin: boolean
}

export interface Category {
	id: number
	name: string
	sort: number
	isHidden: boolean
}

export interface MenuItem {
	id: number
	categoryId: number
	name: string
	description: string
	photoUrl: string
	price: number
	isAvailable: boolean
	isHidden: boolean
	sort: number
}

export interface MenuData {
	categories: Category[]
	items: MenuItem[]
}

export interface OrderItem {
	itemId: number
	name: string
	price: number
	qty: number
}

export interface Order {
	id: number
	tgUserId?: string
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
	items: OrderItem[]
}
