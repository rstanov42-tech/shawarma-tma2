import type { DeliveryType, OrderStatus } from './types'

export function formatPrice(value: number): string {
	return `${value.toLocaleString('ru-RU')} ₽`
}

export function statusLabel(
	status: OrderStatus,
	deliveryType?: DeliveryType,
): string {
	switch (status) {
		case 'new':
			return 'Новый'
		case 'accepted':
			return 'Принят'
		case 'cooking':
			return 'Готовится'
		case 'delivering':
			return deliveryType === 'pickup' ? 'Готов к выдаче' : 'В пути'
		case 'done':
			return 'Доставлен'
		case 'cancelled':
			return 'Отменён'
	}
}

export function nextStatus(status: OrderStatus): OrderStatus | null {
	switch (status) {
		case 'new':
			return 'accepted'
		case 'accepted':
			return 'cooking'
		case 'cooking':
			return 'delivering'
		case 'delivering':
			return 'done'
		default:
			return null
	}
}

export function isClosed(status: OrderStatus): boolean {
	return status === 'done' || status === 'cancelled'
}

export function formatDateTime(value: string): string {
	const date = new Date(value)
	if (Number.isNaN(date.getTime())) return value
	return date.toLocaleString('ru-RU', {
		day: '2-digit',
		month: '2-digit',
		hour: '2-digit',
		minute: '2-digit',
	})
}
