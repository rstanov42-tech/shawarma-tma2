import { useEffect } from 'react'
import { Link } from 'react-router'
import { apiGet } from '../api'
import { MockBack } from '../components/MockBack'
import { ErrorScreen, Loading } from '../components/LoadState'
import { Photo } from '../components/Photo'
import { useBackButton } from '../components/useBackButton'
import { useCart } from '../context/CartContext'
import { formatPrice } from '../format'
import { usePolling } from '../hooks/usePolling'
import type { MenuData, MenuItem } from '../types'

interface CartRow {
	item: MenuItem
	qty: number
}

export function CartPage() {
	useBackButton(true)
	const { cart, setQty, remove } = useCart()
	const { data, loading, error, reload } = usePolling<MenuData>(() =>
		apiGet('/api/menu'),
	)

	// Убираем из корзины блюда, которых больше нет в меню.
	useEffect(() => {
		if (!data) return
		for (const key of Object.keys(cart)) {
			const id = Number(key)
			if (!data.items.some(i => i.id === id)) remove(id)
		}
	}, [data, cart, remove])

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

	const rows: CartRow[] = []
	for (const [key, qty] of Object.entries(cart)) {
		const item = data.items.find(i => i.id === Number(key))
		if (item) rows.push({ item, qty })
	}

	const total = rows.reduce((sum, row) => sum + row.item.price * row.qty, 0)

	return (
		<div>
			<div className='inner-head'>
				<MockBack />
				<h1>Корзина</h1>
			</div>

			{rows.length === 0 ? (
				<div className='state-box'>
					<p className='hint'>Корзина пуста</p>
					<Link to='/'>Перейти в меню</Link>
				</div>
			) : (
				<>
					<div className='cart-list'>
						{rows.map(({ item, qty }) => (
							<div key={item.id} className='cart-item'>
								<Photo
									src={item.photoUrl}
									alt={item.name}
									className='cart-item-photo'
								/>
								<div className='cart-item-info'>
									<div className='cart-item-name'>{item.name}</div>
									<div className='cart-item-price'>
										{formatPrice(item.price)} ·{' '}
										{item.isAvailable ? 'в наличии' : 'нет в наличии'}
									</div>
									<div className='qty-row'>
										<button
											type='button'
											className='qty-btn'
											aria-label='Уменьшить количество'
											disabled={qty <= 1}
											onClick={() => setQty(item.id, qty - 1)}
										>
											−
										</button>
										<span className='qty-value'>{qty}</span>
										<button
											type='button'
											className='qty-btn'
											aria-label='Увеличить количество'
											disabled={qty >= 50}
											onClick={() => setQty(item.id, qty + 1)}
										>
											+
										</button>
									</div>
								</div>
								<div className='cart-item-side'>
									<div className='cart-item-total'>
										{formatPrice(item.price * qty)}
									</div>
									<button
										type='button'
										className='remove-btn'
										onClick={() => remove(item.id)}
									>
										Удалить
									</button>
								</div>
							</div>
						))}
					</div>

					<div className='cart-total'>
						<span>Итого</span>
						<strong>{formatPrice(total)}</strong>
					</div>
					<p className='hint'>Оформление заказа подключим на этапе 8.</p>
				</>
			)}
		</div>
	)
}
