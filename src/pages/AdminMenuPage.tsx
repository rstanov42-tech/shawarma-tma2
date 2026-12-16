import { useState } from 'react'
import { Link } from 'react-router'
import { apiGet, apiPatch, apiPost } from '../api'
import { ErrorScreen, Loading } from '../components/LoadState'
import { MockBack } from '../components/MockBack'
import { useBackButton } from '../components/useBackButton'
import { usePolling } from '../hooks/usePolling'
import { hapticNotify } from '../telegram'
import type { Category, MenuData, MenuItem } from '../types'

interface CategoryValues {
	name: string
	sort: number
	isHidden: boolean
}

interface ItemValues {
	categoryId: number
	name: string
	description: string
	photoUrl: string
	price: number
	sort: number
	isAvailable: boolean
	isHidden: boolean
}

export function AdminMenuPage() {
	useBackButton(true)
	const { data, loading, error, reload } = usePolling<MenuData>(() =>
		apiGet('/api/menu?all=1'),
	)
	const [actionError, setActionError] = useState<string | null>(null)

	const run = async (action: () => Promise<unknown>): Promise<boolean> => {
		setActionError(null)
		try {
			await action()
			hapticNotify('success')
			reload()
			return true
		} catch (e) {
			setActionError(
				e instanceof Error ? e.message : 'Не удалось сохранить',
			)
			hapticNotify('error')
			return false
		}
	}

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

	return (
		<div>
			<MockBack />
			<div className='inner-head'>
				<h1>Меню</h1>
				<p className='hint'>Скрытые позиции не видны клиентам</p>
			</div>

			<p className='admin-back-link'>
				<Link to='/admin'>← К заказам</Link>
			</p>

			{actionError && (
				<p className='form-error' role='alert'>
					{actionError}
				</p>
			)}

			<section className='admin-section'>
				<h2>Категории</h2>
				<div className='editors'>
					{data.categories.map((category) => (
						<CategoryForm
							key={category.id}
							initial={category}
							submitLabel='Сохранить'
							onSubmit={(values) =>
								run(() =>
									apiPatch(`/api/admin/categories/${category.id}`, values),
								)
							}
						/>
					))}
					<CategoryForm
						submitLabel='Добавить категорию'
						onSubmit={(values) =>
							run(() => apiPost('/api/admin/categories', values))
						}
					/>
				</div>
			</section>

			<section className='admin-section'>
				<h2>Блюда</h2>
				{data.categories.length === 0 ? (
					<p className='hint'>Сначала создайте категорию.</p>
				) : (
					<div className='editors'>
						{data.items.map((item) => (
							<ItemForm
								key={item.id}
								initial={item}
								categories={data.categories}
								submitLabel='Сохранить'
								onSubmit={(values) =>
									run(() => apiPatch(`/api/admin/items/${item.id}`, values))
								}
							/>
						))}
						<ItemForm
							categories={data.categories}
							submitLabel='Добавить блюдо'
							onSubmit={(values) =>
								run(() => apiPost('/api/admin/items', values))
							}
						/>
					</div>
				)}
			</section>
		</div>
	)
}

function CategoryForm({
	initial,
	submitLabel,
	onSubmit,
}: {
	initial?: Category
	submitLabel: string
	onSubmit: (values: CategoryValues) => Promise<boolean>
}) {
	const [name, setName] = useState(initial?.name ?? '')
	const [sort, setSort] = useState(String(initial?.sort ?? 0))
	const [isHidden, setIsHidden] = useState(initial?.isHidden ?? false)
	const [saving, setSaving] = useState(false)

	const handleSubmit = async () => {
		if (saving) return
		setSaving(true)
		const ok = await onSubmit({
			name: name.trim(),
			sort: Number(sort),
			isHidden,
		})
		setSaving(false)
		if (ok && !initial) {
			setName('')
			setSort('0')
			setIsHidden(false)
		}
	}

	return (
		<div className='editor-card'>
			<div className='editor-title'>
				{initial ? `Категория №${initial.id}` : 'Новая категория'}
			</div>
			<div className='editor-grid'>
				<label className='field editor-wide'>
					<span className='field-label'>Название</span>
					<input
						className='input'
						type='text'
						value={name}
						disabled={saving}
						onChange={(e) => setName(e.target.value)}
					/>
				</label>
				<label className='field'>
					<span className='field-label'>Сортировка</span>
					<input
						className='input'
						type='number'
						inputMode='numeric'
						value={sort}
						disabled={saving}
						onChange={(e) => setSort(e.target.value)}
					/>
				</label>
				<label className='checkbox-row'>
					<input
						type='checkbox'
						checked={isHidden}
						disabled={saving}
						onChange={(e) => setIsHidden(e.target.checked)}
					/>
					Скрыть от клиентов
				</label>
			</div>
			<button
				type='button'
				className='primary-btn'
				disabled={saving}
				onClick={() => {
					void handleSubmit()
				}}
			>
				{saving ? 'Сохраняем…' : submitLabel}
			</button>
		</div>
	)
}

function ItemForm({
	initial,
	categories,
	submitLabel,
	onSubmit,
}: {
	initial?: MenuItem
	categories: Category[]
	submitLabel: string
	onSubmit: (values: ItemValues) => Promise<boolean>
}) {
	const [categoryId, setCategoryId] = useState(
		initial?.categoryId ?? categories[0]?.id ?? 0,
	)
	const [name, setName] = useState(initial?.name ?? '')
	const [description, setDescription] = useState(initial?.description ?? '')
	const [photoUrl, setPhotoUrl] = useState(initial?.photoUrl ?? '')
	const [price, setPrice] = useState(String(initial?.price ?? 0))
	const [sort, setSort] = useState(String(initial?.sort ?? 0))
	const [isAvailable, setIsAvailable] = useState(initial?.isAvailable ?? true)
	const [isHidden, setIsHidden] = useState(initial?.isHidden ?? false)
	const [saving, setSaving] = useState(false)

	const handleSubmit = async () => {
		if (saving) return
		setSaving(true)
		const ok = await onSubmit({
			categoryId,
			name: name.trim(),
			description: description.trim(),
			photoUrl: photoUrl.trim(),
			price: Number(price),
			sort: Number(sort),
			isAvailable,
			isHidden,
		})
		setSaving(false)
		if (ok && !initial) {
			setName('')
			setDescription('')
			setPhotoUrl('')
			setPrice('0')
			setSort('0')
			setIsAvailable(true)
			setIsHidden(false)
		}
	}

	return (
		<div className='editor-card'>
			<div className='editor-title'>
				{initial ? `${initial.name} · №${initial.id}` : 'Новое блюдо'}
			</div>
			<div className='editor-grid'>
				<label className='field editor-wide'>
					<span className='field-label'>Название</span>
					<input
						className='input'
						type='text'
						value={name}
						disabled={saving}
						onChange={(e) => setName(e.target.value)}
					/>
				</label>
				<label className='field'>
					<span className='field-label'>Категория</span>
					<select
						className='input'
						value={categoryId}
						disabled={saving}
						onChange={(e) => setCategoryId(Number(e.target.value))}
					>
						{categories.map((category) => (
							<option key={category.id} value={category.id}>
								{category.name}
							</option>
						))}
					</select>
				</label>
				<label className='field'>
					<span className='field-label'>Цена, ₽</span>
					<input
						className='input'
						type='number'
						inputMode='numeric'
						min={0}
						value={price}
						disabled={saving}
						onChange={(e) => setPrice(e.target.value)}
					/>
				</label>
				<label className='field'>
					<span className='field-label'>Сортировка</span>
					<input
						className='input'
						type='number'
						inputMode='numeric'
						value={sort}
						disabled={saving}
						onChange={(e) => setSort(e.target.value)}
					/>
				</label>
				<label className='field editor-wide'>
					<span className='field-label'>Фото (URL)</span>
					<input
						className='input'
						type='url'
						placeholder='https://…'
						value={photoUrl}
						disabled={saving}
						onChange={(e) => setPhotoUrl(e.target.value)}
					/>
				</label>
				<label className='field editor-wide'>
					<span className='field-label'>Описание</span>
					<textarea
						className='textarea'
						rows={2}
						value={description}
						disabled={saving}
						onChange={(e) => setDescription(e.target.value)}
					/>
				</label>
				<label className='checkbox-row'>
					<input
						type='checkbox'
						checked={isAvailable}
						disabled={saving}
						onChange={(e) => setIsAvailable(e.target.checked)}
					/>
					В наличии
				</label>
				<label className='checkbox-row'>
					<input
						type='checkbox'
						checked={isHidden}
						disabled={saving}
						onChange={(e) => setIsHidden(e.target.checked)}
					/>
					Скрыть от клиентов
				</label>
			</div>
			<button
				type='button'
				className='primary-btn'
				disabled={saving}
				onClick={() => {
					void handleSubmit()
				}}
			>
				{saving ? 'Сохраняем…' : submitLabel}
			</button>
		</div>
	)
}
