import { Link, useLocation, useParams } from 'react-router'
import { MockBack } from '../components/MockBack'
import { useBackButton } from '../components/useBackButton'
import { formatDateTime, formatPrice, statusLabel } from '../format'
import type { Order } from '../types'

interface OrderLocationState {
	order?: Order
}

export function OrderPage() {
	useBackButton(true)
	const { id } = useParams()
	const location = useLocation()
	const order = (location.state as OrderLocationState | null)?.order ?? null

	if (!order) {
		return (
			<>
				<MockBack />
				<div className='inner-head'>
					<h1>Заказ №{id ?? '—'}</h1>
				</div>
				<div className='state-box'>
					<p className='hint'>
						Подробности и обновление статуса появятся на следующем этапе.
					</p>
					<Link to='/'>В меню</Link>
				</div>
			</>
		)
	}

	return (
		<>
			<MockBack />
			<div className='inner-head'>
				<h1>Заказ №{order.id} оформлен</h1>
				<p className='hint'>Мы передали его оператору.</p>
			</div>

			<div className='order-card'>
				<div className='order-row'>
					<span className='order-label'>Статус</span>
					<strong>{statusLabel(order.status, order.deliveryType)}</strong>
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

			<div className='order-actions'>
				<Link className='secondary-btn' to='/'>
					В меню
				</Link>
				<Link className='secondary-btn' to='/orders'>
					Мои заказы
				</Link>
			</div>
		</>
	)
}
