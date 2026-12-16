import { useState } from 'react'
import { Link } from 'react-router'
import { apiGet, apiPatch } from '../api'
import { ErrorScreen, Loading } from '../components/LoadState'
import {
	formatDateTime,
	formatPrice,
	nextStatus,
	statusLabel,
} from '../format'
import { usePolling } from '../hooks/usePolling'
import { hapticNotify } from '../telegram'
import type { Order, OrderStatus } from '../types'

interface OrdersResponse {
	orders: Order[]
}

const FILTERS: Array<{ value: OrderStatus | 'all'; label: string }> = [
	{ value: 'all', label: 'Все' },
	{ value: 'new', label: 'Новые' },
	{ value: 'accepted', label: 'Принятые' },
	{ value: 'cooking', label: 'Готовятся' },
	{ value: 'delivering', label: 'В доставке' },
	{ value: 'done', label: 'Завершённые' },
	{ value: 'cancelled', label: 'Отменённые' },
]

function actionLabel(target: OrderStatus, order: Order): string {
	switch (target) {
		case 'accepted':
			return 'Принять'
		case 'cooking':
			return 'Готовится'
		case 'delivering':
			return order.deliveryType === 'pickup' ? 'Готов к выдаче' : 'В путь'
		case 'done':
			return 'Завершить'
		default:
			return statusLabel(target, order.deliveryType)
	}
}

export function AdminPage() {
	const [filter, setFilter] = useState<OrderStatus | 'all'>('all')
	const { data, loading, error, reload } = usePolling<OrdersResponse>(
		() => apiGet('/api/orders?scope=all'),
		5000,
	)

	if (loading && !data) return <Loading />
	if (error && !data) return <ErrorScreen message={error} onRetry={reload} />
	if (!data) return null

	const orders = data.orders.filter(
		(order) => filter === 'all' || order.status === filter,
	)

	return (
		<div>
			<header className='page-head'>
				<div>
					<h1>Оператор</h1>
					<p className='hint'>Заказы обновляются автоматически</p>
				</div>
				<Link to='/admin/menu' className='secondary-btn'>
					Меню
				</Link>
			</header>

			<div className='filters' role='group' aria-label='Фильтр по статусу'>
				{FILTERS.map((item) => (
					<button
						key={item.value}
						type='button'
						className={`filter-chip${filter === item.value ? ' active' : ''}`}
						onClick={() => setFilter(item.value)}
					>
						{item.label}
					</button>
				))}
			</div>

			{orders.length === 0 ? (
				<p className='hint'>Заказов с таким статусом нет.</p>
			) : (
				<div className='admin-list'>
					{orders.map((order) => (
						<AdminOrderCard
							key={order.id}
							order={order}
							onUpdated={reload}
						/>
					))}
				</div>
			)}

			{error && data && (
				<p className='form-error' role='alert'>
					Не удалось обновить: {error}
				</p>
			)}
		</div>
	)
}

function AdminOrderCard({
	order,
	onUpdated,
}: {
	order: Order
	onUpdated: () => void
}) {
	const [saving, setSaving] = useState(false)
	const [actionError, setActionError] = useState<string | null>(null)
	const target = nextStatus(order.status)

	const handleNext = async () => {
		if (!target || saving) return
		setSaving(true)
		setActionError(null)
		try {
			await apiPatch<{ order: Order }>(`/api/orders/${order.id}`, {
				status: target,
			})
			hapticNotify('success')
			onUpdated()
		} catch (e) {
			setActionError(
				e instanceof Error ? e.message : 'Не удалось изменить статус',
			)
			hapticNotify('error')
		} finally {
			setSaving(false)
		}
	}

	return (
		<article className='admin-order'>
			<div className='admin-order-head'>
				<div>
					<strong>Заказ №{order.id}</strong>
					<div className='hint'>{formatDateTime(order.createdAt)}</div>
				</div>
				<span className={`status status-${order.status}`}>
					{statusLabel(order.status, order.deliveryType)}
				</span>
			</div>

			<div className='admin-meta'>
				<div>
					<span className='order-label'>Клиент</span>
					<div>{order.customerName}</div>
				</div>
				<div>
					<span className='order-label'>Телефон</span>
					<div>
						<a href={`tel:${order.phone}`}>{order.phone}</a>
					</div>
				</div>
				<div className='admin-wide'>
					<span className='order-label'>Получение</span>
					<div>
						{order.deliveryType === 'pickup'
							? 'Самовывоз'
							: `Доставка: ${order.address ?? '—'}`}
					</div>
				</div>
				{order.comment && (
					<div className='admin-wide'>
						<span className='order-label'>Комментарий</span>
						<div>{order.comment}</div>
					</div>
				)}
			</div>

			<ul className='admin-items'>
				{order.items.map((item) => (
					<li key={item.itemId}>
						<span>
							{item.name} × {item.qty}
						</span>
						<span>{formatPrice(item.price * item.qty)}</span>
					</li>
				))}
			</ul>

			<div className='admin-order-foot'>
				<strong>{formatPrice(order.total)}</strong>
				{target && (
					<button
						type='button'
						className='primary-btn'
						disabled={saving}
						onClick={() => {
							void handleNext()
						}}
					>
						{saving ? 'Сохраняем…' : actionLabel(target, order)}
					</button>
				)}
			</div>

			{order.notifyError && (
				<p className='form-error'>
					Уведомление не отправлено: {order.notifyError}
				</p>
			)}
			{actionError && (
				<p className='form-error' role='alert'>
					{actionError}
				</p>
			)}
		</article>
	)
}
