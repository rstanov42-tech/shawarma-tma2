import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { apiGet, apiPost } from '../api'
import { useAuth } from '../auth'
import { ErrorScreen, Loading } from '../components/LoadState'
import { MainButton } from '../components/MainButton'
import { MockBack } from '../components/MockBack'
import { Photo } from '../components/Photo'
import { useBackButton } from '../components/useBackButton'
import { useCart } from '../context/CartContext'
import { formatPrice } from '../format'
import { usePolling } from '../hooks/usePolling'
import {
	hapticNotify,
	inTelegram,
	requestContactPhone,
	requestWriteAccess,
} from '../telegram'
import type { DeliveryType, MenuData, MenuItem, Order } from '../types'

interface CartRow {
	item: MenuItem
	qty: number
}

interface CreateOrderResponse {
	order: Order
}

export function CartPage() {
	useBackButton(true)
	const user = useAuth()
	const navigate = useNavigate()
	const { cart, setQty, remove, clear } = useCart()
	const { data, loading, error, reload } = usePolling<MenuData>(() =>
		apiGet('/api/menu'),
	)

	const [customerName, setCustomerName] = useState(user.firstName)
	const [phone, setPhone] = useState('')
	const [deliveryType, setDeliveryType] = useState<DeliveryType>('delivery')
	const [address, setAddress] = useState('')
	const [comment, setComment] = useState('')
	const [submitting, setSubmitting] = useState(false)
	const [submitError, setSubmitError] = useState<string | null>(null)

	// Убираем из корзины блюда, которых больше нет в меню.
	useEffect(() => {
		if (!data) return
		for (const key of Object.keys(cart)) {
			const id = Number(key)
			if (!data.items.some(i => i.id === id)) remove(id)
		}
	}, [data, cart, remove])

	// Любое изменение формы скрывает прошлую ошибку отправки.
	useEffect(() => {
		setSubmitError(null)
	}, [customerName, phone, deliveryType, address, comment])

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

	const handleRequestContact = async () => {
		const value = await requestContactPhone()
		if (value) setPhone(value)
	}

	const validate = (): string | null => {
		if (rows.length === 0) return 'Корзина пуста'
		if (rows.some(row => !row.item.isAvailable || row.item.isHidden)) {
			return 'Уберите недоступные блюда из корзины'
		}
		const name = customerName.trim()
		if (name.length === 0) return 'Укажите имя'
		if (name.length > 100) return 'Имя слишком длинное'
		const digits = phone.replace(/\D/g, '')
		if (digits.length < 10 || digits.length > 15) {
			return 'Укажите корректный телефон'
		}
		if (deliveryType === 'delivery') {
			const addr = address.trim()
			if (addr.length < 3) return 'Укажите адрес доставки'
			if (addr.length > 300) return 'Адрес слишком длинный'
		}
		if (comment.trim().length > 500) return 'Комментарий слишком длинный'
		return null
	}

	const handleSubmit = async () => {
		if (submitting) return
		setSubmitError(null)
		const validationError = validate()
		if (validationError) {
			setSubmitError(validationError)
			hapticNotify('error')
			return
		}

		setSubmitting(true)
		try {
			if (inTelegram) {
				// Если пользователь откажет в доступе — заказ всё равно оформляем.
				await requestWriteAccess()
			}

			const { order } = await apiPost<CreateOrderResponse>('/api/orders', {
				customerName: customerName.trim(),
				phone: phone.trim(),
				deliveryType,
				address: deliveryType === 'delivery' ? address.trim() : null,
				comment: comment.trim(),
				items: rows.map(({ item, qty }) => ({ itemId: item.id, qty })),
			})

			clear()
			hapticNotify('success')
			navigate(`/orders/${order.id}`, { replace: true, state: { order } })
		} catch (e) {
			setSubmitError(
				e instanceof Error ? e.message : 'Не удалось оформить заказ',
			)
			hapticNotify('error')
		} finally {
			setSubmitting(false)
		}
	}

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
											disabled={submitting || qty <= 1}
											onClick={() => setQty(item.id, qty - 1)}
										>
											−
										</button>
										<span className='qty-value'>{qty}</span>
										<button
											type='button'
											className='qty-btn'
											aria-label='Увеличить количество'
											disabled={submitting || qty >= 50}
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
										disabled={submitting}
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

					<section className='checkout'>
						<h2>Оформление</h2>

						<div className='field'>
							<label className='field-label' htmlFor='customerName'>
								Имя
							</label>
							<input
								id='customerName'
								className='input'
								type='text'
								autoComplete='name'
								value={customerName}
								disabled={submitting}
								onChange={e => setCustomerName(e.target.value)}
							/>
						</div>

						<div className='field'>
							<label className='field-label' htmlFor='phone'>
								Телефон
							</label>
							<div className='phone-row'>
								<input
									id='phone'
									className='input'
									type='tel'
									inputMode='tel'
									autoComplete='tel'
									placeholder='+7 999 123-45-67'
									value={phone}
									disabled={submitting}
									onChange={e => setPhone(e.target.value)}
								/>
								{inTelegram && (
									<button
										type='button'
										className='secondary-btn phone-btn'
										disabled={submitting}
										onClick={() => {
											void handleRequestContact()
										}}
									>
										Из Telegram
									</button>
								)}
							</div>
						</div>

						<div className='field'>
							<span className='field-label'>Способ получения</span>
							<div
								className='segmented'
								role='group'
								aria-label='Способ получения'
							>
								<button
									type='button'
									className={`segment${deliveryType === 'delivery' ? ' active' : ''}`}
									aria-pressed={deliveryType === 'delivery'}
									disabled={submitting}
									onClick={() => setDeliveryType('delivery')}
								>
									Доставка
								</button>
								<button
									type='button'
									className={`segment${deliveryType === 'pickup' ? ' active' : ''}`}
									aria-pressed={deliveryType === 'pickup'}
									disabled={submitting}
									onClick={() => setDeliveryType('pickup')}
								>
									Самовывоз
								</button>
							</div>
						</div>

						{deliveryType === 'delivery' && (
							<div className='field'>
								<label className='field-label' htmlFor='address'>
									Адрес доставки
								</label>
								<input
									id='address'
									className='input'
									type='text'
									autoComplete='street-address'
									placeholder='Улица, дом, квартира'
									value={address}
									disabled={submitting}
									onChange={e => setAddress(e.target.value)}
								/>
							</div>
						)}

						<div className='field'>
							<label className='field-label' htmlFor='comment'>
								Комментарий
							</label>
							<textarea
								id='comment'
								className='textarea'
								rows={2}
								placeholder='Например, без лука'
								value={comment}
								disabled={submitting}
								onChange={e => setComment(e.target.value)}
							/>
						</div>
					</section>

					{submitError && (
						<p className='form-error' role='alert'>
							{submitError}
						</p>
					)}
				</>
			)}

			{rows.length > 0 && (
				<MainButton
					text={`Оформить заказ · ${formatPrice(total)}`}
					onClick={() => {
						void handleSubmit()
					}}
					loading={submitting}
					disabled={submitting}
				/>
			)}
		</div>
	)
}
