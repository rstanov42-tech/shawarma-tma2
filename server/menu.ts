import { sql } from './db.js'
import { HttpError } from './http.js'

export interface CategoryInput {
	name: string
	sort: number
	isHidden: boolean
}

export interface CategoryPatch {
	name?: string
	sort?: number
	isHidden?: boolean
}

export interface ItemInput {
	categoryId: number
	name: string
	description: string
	photoUrl: string
	price: number
	isAvailable: boolean
	isHidden: boolean
	sort: number
}

export type ItemPatch = Partial<ItemInput>

function hasField(body: Record<string, unknown>, key: string): boolean {
	return Object.prototype.hasOwnProperty.call(body, key)
}

function parseName(value: unknown): string {
	if (typeof value !== 'string') {
		throw new HttpError(400, 'Название должно быть строкой')
	}
	const name = value.trim()
	if (name.length === 0) throw new HttpError(400, 'Укажите название')
	if (name.length > 100) throw new HttpError(400, 'Название слишком длинное')
	return name
}

function parseSort(value: unknown): number {
	if (
		typeof value !== 'number' ||
		!Number.isInteger(value) ||
		Math.abs(value) > 100000
	) {
		throw new HttpError(400, 'Сортировка должна быть целым числом')
	}
	return value
}

function parseFlag(value: unknown, label: string): boolean {
	if (typeof value !== 'boolean') {
		throw new HttpError(400, `Поле «${label}» должно быть true или false`)
	}
	return value
}

function parseCategoryId(value: unknown): number {
	if (typeof value !== 'number' || !Number.isSafeInteger(value) || value <= 0) {
		throw new HttpError(400, 'Выберите категорию')
	}
	return value
}

function parsePrice(value: unknown): number {
	if (
		typeof value !== 'number' ||
		!Number.isSafeInteger(value) ||
		value < 0 ||
		value > 1000000
	) {
		throw new HttpError(400, 'Цена должна быть целым числом от 0 до 1 000 000')
	}
	return value
}

function parseDescription(value: unknown): string {
	if (typeof value !== 'string') {
		throw new HttpError(400, 'Описание должно быть строкой')
	}
	const text = value.trim()
	if (text.length > 1000) throw new HttpError(400, 'Описание слишком длинное')
	return text
}

function parsePhotoUrl(value: unknown): string {
	if (typeof value !== 'string') {
		throw new HttpError(400, 'Ссылка на фото должна быть строкой')
	}
	const url = value.trim()
	if (url.length > 500) {
		throw new HttpError(400, 'Ссылка на фото слишком длинная')
	}
	if (url !== '' && !/^(https?:\/\/|\/)/i.test(url)) {
		throw new HttpError(
			400,
			'Ссылка на фото должна начинаться с http://, https:// или /',
		)
	}
	return url
}

export function parseCategoryCreate(
	body: Record<string, unknown>,
): CategoryInput {
	return {
		name: parseName(body.name),
		sort: hasField(body, 'sort') ? parseSort(body.sort) : 0,
		isHidden: hasField(body, 'isHidden')
			? parseFlag(body.isHidden, 'Скрыть')
			: false,
	}
}

export function parseCategoryPatch(
	body: Record<string, unknown>,
): CategoryPatch {
	const patch: CategoryPatch = {}
	if (hasField(body, 'name')) patch.name = parseName(body.name)
	if (hasField(body, 'sort')) patch.sort = parseSort(body.sort)
	if (hasField(body, 'isHidden')) {
		patch.isHidden = parseFlag(body.isHidden, 'Скрыть')
	}
	if (Object.keys(patch).length === 0) {
		throw new HttpError(400, 'Нет полей для изменения')
	}
	return patch
}

export function parseItemCreate(body: Record<string, unknown>): ItemInput {
	return {
		categoryId: parseCategoryId(body.categoryId),
		name: parseName(body.name),
		description: hasField(body, 'description')
			? parseDescription(body.description)
			: '',
		photoUrl: hasField(body, 'photoUrl') ? parsePhotoUrl(body.photoUrl) : '',
		price: parsePrice(body.price),
		isAvailable: hasField(body, 'isAvailable')
			? parseFlag(body.isAvailable, 'В наличии')
			: true,
		isHidden: hasField(body, 'isHidden')
			? parseFlag(body.isHidden, 'Скрыть')
			: false,
		sort: hasField(body, 'sort') ? parseSort(body.sort) : 0,
	}
}

export function parseItemPatch(body: Record<string, unknown>): ItemPatch {
	const patch: ItemPatch = {}
	if (hasField(body, 'categoryId')) {
		patch.categoryId = parseCategoryId(body.categoryId)
	}
	if (hasField(body, 'name')) patch.name = parseName(body.name)
	if (hasField(body, 'description')) {
		patch.description = parseDescription(body.description)
	}
	if (hasField(body, 'photoUrl')) {
		patch.photoUrl = parsePhotoUrl(body.photoUrl)
	}
	if (hasField(body, 'price')) patch.price = parsePrice(body.price)
	if (hasField(body, 'isAvailable')) {
		patch.isAvailable = parseFlag(body.isAvailable, 'В наличии')
	}
	if (hasField(body, 'isHidden')) {
		patch.isHidden = parseFlag(body.isHidden, 'Скрыть')
	}
	if (hasField(body, 'sort')) patch.sort = parseSort(body.sort)
	if (Object.keys(patch).length === 0) {
		throw new HttpError(400, 'Нет полей для изменения')
	}
	return patch
}

export async function assertCategoryExists(categoryId: number): Promise<void> {
	const [row] = await sql`
		select id from categories where id = ${categoryId}
	`
	if (!row) throw new HttpError(400, 'Категория не найдена')
}
