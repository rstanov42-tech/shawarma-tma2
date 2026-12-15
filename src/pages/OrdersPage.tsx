import { Link } from 'react-router'
import { apiGet } from '../api'
import { ErrorScreen, Loading } from '../components/LoadState'
import { formatDateTime, formatPrice, statusLabel } from '../format'
import { usePolling } from '../hooks/usePolling'
import type { Order } from '../types'

interface OrdersResponse {
	orders: Order[]
}

export function OrdersPage() {
	const { data, loading, error, reload } = usePolling<OrdersResponse>(
		() => apiGet('/api/orders?scope=my'),
		10000,
	)

	if (loading && !data) return <Loading />
	if (error && !data) return <ErrorScreen message={error} onRetry={reload} />
	if (!data) return null

	return (
		<div>
			<header className='page-head'>
				<div>
					<h1>Мои заказы</h1>
					<p className='hint'>Статус обновляется автоматически</p>
				</div>
			</header>

			{data.orders.length === 0 ? (
				<div className='state-box'>
					<p className='hint'>Заказов пока нет</p>
					<Link to='/'>Перейти в меню</Link>
				</div>
			) : (
				<div className='orders-list'>
					{data.orders.map(order => (
						<Link
							key={order.id}
							to={`/orders/${order.id}`}
							className='order-list-item'
						>
							<div className='order-list-head'>
								<strong>Заказ №{order.id}</strong>
								<span className={`status status-${order.status}`}>
									{statusLabel(order.status, order.deliveryType)}
								</span>
							</div>
							<div className='order-list-items'>
								{order.items
									.map(item => `${item.name} × ${item.qty}`)
									.join(', ')}
							</div>
							<div className='order-list-foot'>
								<span className='hint'>{formatDateTime(order.createdAt)}</span>
								<strong>{formatPrice(order.total)}</strong>
							</div>
						</Link>
					))}
				</div>
			)}

			{error && data && (
				<p className='form-error' role='alert'>
					Не удалось обновить список: {error}
				</p>
			)}
		</div>
	)
}
