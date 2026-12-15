import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { apiGet, apiPatch } from '../api'
import { ErrorScreen, Loading } from '../components/LoadState'
import { MockBack } from '../components/MockBack'
import { useBackButton } from '../components/useBackButton'
import { formatDateTime, formatPrice, isClosed, statusLabel } from '../format'
import { usePolling } from '../hooks/usePolling'
import { hapticNotify, showConfirm } from '../telegram'
import type { Order } from '../types'

interface OrderResponse {
	order: Order
}

export function OrderPage() {
	useBackButton(true)
	const { id } = useParams()
	const orderId = Number(id)
	const validId = Number.isInteger(orderId) && orderId > 0

	const { data, loading, error, reload } = usePolling<OrderResponse>(
		() => {
			if (!validId) {
				return Promise.reject(new Error('Неверный номер заказа'))
			}
			return apiGet(`/api/orders/${orderId}`)
		},
		result => (isClosed(result.order.status) ? null : 5000),
	)

	const [cancelling, setCancelling] = useState(false)
	const [cancelError, setCancelError] = useState<string | null>(null)

	if (loading && !data) {
		return (
			<>
				<MockBack />
				<Loading />
			</>
		)
	}

	if (error && !data) {
		return (
			<>
				<MockBack />
				<ErrorScreen message={error} onRetry={reload} />
			</>
		)
	}

	if (!data) return null

	const order = data.order
	const canCancel = order.status === 'new'

	const handleCancel = async () => {
		const confirmed = await showConfirm(
			'Отменить заказ? Это действие нельзя отменить.',
		)
		if (!confirmed) return

		setCancelling(true)
		setCancelError(null)
		try {
			await apiPatch<OrderResponse>(`/api/orders/${order.id}`, {
				status: 'cancelled',
			})
			hapticNotify('success')
			reload()
		} catch (e) {
			setCancelError(
				e instanceof Error ? e.message : 'Не удалось отменить заказ',
			)
			hapticNotify('error')
		} finally {
			setCancelling(false)
		}
	}

	return (
		<div>
			<MockBack />
			<div className='inner-head'>
				<h1>Заказ №{order.id}</h1>
				<p className='hint'>
					{isClosed(order.status)
						? 'Заказ завершён'
						: 'Статус обновляется автоматически'}
				</p>
			</div>

			<div className='order-card'>
				<div className='order-row'>
					<span className='order-label'>Статус</span>
					<span className={`status status-${order.status}`}>
						{statusLabel(order.status, order.deliveryType)}
					</span>
				</div>
				<div className='order-row'>
					<span className='order-label'>Получение</span>
					<strong>
						{order.deliveryType === 'pickup' ? 'Самовывоз' : 'Доставка'}
					</strong>
				</div>
				{order.address && (
					<div className='order-row'>
						<span className='order-label'>Адрес</span>
						<span>{order.address}</span>
					</div>
				)}
				<div className='order-row'>
					<span className='order-label'>Телефон</span>
					<span>{order.phone}</span>
				</div>
				{order.comment && (
					<div className='order-row'>
						<span className='order-label'>Комментарий</span>
						<span>{order.comment}</span>
					</div>
				)}
				<div className='order-row'>
					<span className='order-label'>Создан</span>
					<span>{formatDateTime(order.createdAt)}</span>
				</div>
				<div className='order-row'>
					<span className='order-label'>Обновлён</span>
					<span>{formatDateTime(order.updatedAt)}</span>
				</div>
			</div>

			<div className='order-card'>
				{order.items.map(item => (
					<div key={item.itemId} className='order-row'>
						<span>
							{item.name} × {item.qty}
						</span>
						<span>{formatPrice(item.price * item.qty)}</span>
					</div>
				))}
				<div className='order-row order-total'>
					<span>Итого</span>
					<strong>{formatPrice(order.total)}</strong>
				</div>
			</div>

			{canCancel && (
				<button
					type='button'
					className='danger-btn'
					disabled={cancelling}
					onClick={() => {
						void handleCancel()
					}}
				>
					{cancelling ? 'Отменяем…' : 'Отменить заказ'}
				</button>
			)}

			{cancelError && (
				<p className='form-error' role='alert'>
					{cancelError}
				</p>
			)}

			{error && data && (
				<p className='form-error' role='alert'>
					Не удалось обновить статус: {error}
				</p>
			)}

			<div className='order-actions'>
				<Link className='secondary-btn' to='/orders'>
					Мои заказы
				</Link>
				<Link className='secondary-btn' to='/'>
					В меню
				</Link>
			</div>
		</div>
	)
}
