import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { apiGet } from '../api'
import { MainButton } from '../components/MainButton'
import { MockBack } from '../components/MockBack'
import { ErrorScreen, Loading } from '../components/LoadState'
import { Photo } from '../components/Photo'
import { useBackButton } from '../components/useBackButton'
import { useCart } from '../context/CartContext'
import { formatPrice } from '../format'
import { usePolling } from '../hooks/usePolling'
import { hapticNotify } from '../telegram'
import type { MenuData } from '../types'

export function ItemPage() {
	const { id } = useParams()
	const navigate = useNavigate()
	const { add } = useCart()
	const [qty, setQty] = useState(1)
	const itemId = Number(id)

	const { data, loading, error, reload } = usePolling<MenuData>(() =>
		apiGet('/api/menu'),
	)

	useBackButton(true)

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

	const item = data?.items.find(i => i.id === itemId) ?? null

	if (!item) {
		return (
			<>
				<MockBack />
				<div className='state-box'>
					<p className='error-text'>Блюдо не найдено</p>
					<Link to='/'>Вернуться в меню</Link>
				</div>
			</>
		)
	}

	const total = item.price * qty

	const handleAdd = () => {
		add(item.id, qty)
		hapticNotify('success')
		navigate('/cart')
	}

	return (
		<>
			<MockBack />
			<article className='item-detail'>
				<Photo src={item.photoUrl} alt={item.name} className='item-hero' />
				<div>
					<h1>{item.name}</h1>
					{item.description && <p className='item-desc'>{item.description}</p>}
				</div>
				<div className='item-detail-price'>{formatPrice(item.price)}</div>
				{!item.isAvailable && (
					<p className='unavailable-label'>Сейчас нет в наличии</p>
				)}
				{item.isAvailable && (
					<div className='qty-row'>
						<button
							type='button'
							className='qty-btn'
							aria-label='Уменьшить количество'
							disabled={qty <= 1}
							onClick={() => setQty(q => Math.max(1, q - 1))}
						>
							−
						</button>
						<span className='qty-value'>{qty}</span>
						<button
							type='button'
							className='qty-btn'
							aria-label='Увеличить количество'
							disabled={qty >= 50}
							onClick={() => setQty(q => Math.min(50, q + 1))}
						>
							+
						</button>
					</div>
				)}
			</article>
			<MainButton
				text={`В корзину · ${formatPrice(total)}`}
				onClick={handleAdd}
				hidden={!item.isAvailable}
				disabled={!item.isAvailable}
			/>
		</>
	)
}
