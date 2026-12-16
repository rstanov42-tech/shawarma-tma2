import { parse, validate } from '@tma.js/init-data-node'
import type { InitData } from '@tma.js/init-data-node'
import { HttpError } from './http.js'

export interface AuthUser {
	id: number
	firstName: string
	username?: string
	allowsWriteToPm?: boolean
	isAdmin: boolean
}

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]'])

export function mockAuthAllowed(req: Request): boolean {
	const vercelEnv = process.env.VERCEL_ENV ?? 'development'
	const local = LOCAL_HOSTS.has(new URL(req.url).hostname)
	return (
		process.env.ALLOW_MOCK_AUTH === '1' && vercelEnv === 'development' && local
	)
}

export function adminIds(): number[] {
	return (process.env.ADMIN_IDS ?? '')
		.split(',')
		.map(part => part.trim())
		.filter(part => part.length > 0)
		.map(part => Number(part))
		.filter(id => Number.isSafeInteger(id) && id > 0)
}

interface MockUser {
	id?: unknown
	first_name?: unknown
	username?: unknown
}

export function authenticate(req: Request): AuthUser {
	const raw = req.headers.get('authorization') ?? ''
	const trimmed = raw.trim()
	const spaceIndex = trimmed.indexOf(' ')
	const scheme = spaceIndex === -1 ? trimmed : trimmed.slice(0, spaceIndex)
	const payload = spaceIndex === -1 ? '' : trimmed.slice(spaceIndex + 1).trim()

	if (scheme === 'tma' && payload.length > 0) {
		const botToken = process.env.BOT_TOKEN
		if (!botToken) {
			// withError превратит в 500 и не покажет детали пользователю.
			throw new Error('BOT_TOKEN не задан на сервере')
		}

		try {
			validate(payload, botToken, { expiresIn: 86400 })
		} catch {
			throw new HttpError(
				401,
				'Неверные данные Telegram или срок действия истёк',
			)
		}

		let parsed: InitData
		try {
			parsed = parse(payload)
		} catch {
			throw new HttpError(401, 'Не удалось разобрать данные Telegram')
		}

		const u = parsed.user
		if (!u) throw new HttpError(401, 'В данных Telegram нет пользователя')

		return {
			id: u.id,
			firstName: u.first_name,
			username: u.username,
			allowsWriteToPm: u.allows_write_to_pm,
			isAdmin: adminIds().includes(u.id),
		}
	}

	if (scheme === 'mock') {
		if (!mockAuthAllowed(req)) {
			throw new HttpError(401, 'Нет авторизации')
		}

		let data: MockUser
		try {
			data = JSON.parse(decodeURIComponent(payload)) as MockUser
		} catch {
			throw new HttpError(401, 'Некорректный мок-пользователь')
		}

		if (typeof data.id !== 'number' || !Number.isSafeInteger(data.id)) {
			throw new HttpError(401, 'Некорректный мок-пользователь')
		}
		if (typeof data.first_name !== 'string' || data.first_name.trim() === '') {
			throw new HttpError(401, 'Некорректный мок-пользователь')
		}

		return {
			id: data.id,
			firstName: data.first_name,
			username: typeof data.username === 'string' ? data.username : undefined,
			isAdmin: adminIds().includes(data.id),
		}
	}

	throw new HttpError(401, 'Нет авторизации')
}

export function requireAdmin(req: Request): AuthUser {
	const user = authenticate(req)
	if (!user.isAdmin) {
		throw new HttpError(403, 'Доступ только для оператора')
	}
	return user
}
