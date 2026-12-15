import { Link, useNavigate } from 'react-router'
import { apiGet } from '../api'
import { useAuth } from '../auth'
import { ErrorScreen, Loading } from '../components/LoadState'
import { Photo } from '../components/Photo'
import { useCart } from '../context/CartContext'
import { formatPrice } from '../format'
import { usePolling } from '../hooks/usePolling'
import type { MenuData, MenuItem } from '../types'

export function MenuPage() {
	const user = useAuth()
	const { count } = useCart()
	const navigate = useNavigate()
	const { data, loading, error, reload } = usePolling<MenuData>(() =>
		apiGet('/api/menu'),
	)

	if (loading && !data) return <Loading />
	if (error && !data) return <ErrorScreen message={error} onRetry={reload} />
	if (!data) return null

	const itemsByCategory = new Map<number, MenuItem[]>()
	for (const item of data.items) {
		const list = itemsByCategory.get(item.categoryId) ?? []
		list.push(item)
		itemsByCategory.set(item.categoryId, list)
	}

	const categories = data.categories.filter(
		category => (itemsByCategory.get(category.id)?.length ?? 0) > 0,
	)

	return (
		<div>
			<header className='page-head'>
				<div>
					<h1>Шаверма</h1>
					<p className='hint'>Привет, {user.firstName}!</p>
				</div>
				<Link to='/cart' className='cart-link' aria-label='Корзина'>
					🛒
					{count > 0 && <span className='badge'>{count}</span>}
				</Link>
			</header>

			{categories.length === 0 && <p className='hint'>Меню пока пустое.</p>}

			{categories.map(category => (
				<section key={category.id} className='category'>
					<h2>{category.name}</h2>
					<div className='items-grid'>
						{(itemsByCategory.get(category.id) ?? []).map(item => (
							<button
								key={item.id}
								type='button'
								className={`item-card${item.isAvailable ? '' : ' unavailable'}`}
								disabled={!item.isAvailable}
								onClick={() => navigate(`/item/${item.id}`)}
							>
								<Photo
									src={item.photoUrl}
									alt={item.name}
									className='item-photo'
								/>
								<div className='item-body'>
									<div className='item-name'>{item.name}</div>
									{item.description && (
										<div className='item-desc'>{item.description}</div>
									)}
									<div className='item-price'>
										{item.isAvailable
											? formatPrice(item.price)
											: 'Нет в наличии'}
									</div>
								</div>
							</button>
						))}
					</div>
				</section>
			))}
		</div>
	)
}
