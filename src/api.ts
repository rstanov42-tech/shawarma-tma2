import { authHeader } from './telegram'

export class ApiError extends Error {
	status: number

	constructor(status: number, message: string) {
		super(message)
		this.name = 'ApiError'
		this.status = status
	}
}

export async function api<T>(
	path: string,
	options: RequestInit = {},
): Promise<T> {
	const headers = new Headers(options.headers)

	const auth = authHeader()
	if (auth) headers.set('Authorization', auth)

	if (options.body !== undefined && !headers.has('Content-Type')) {
		headers.set('Content-Type', 'application/json')
	}

	let res: Response
	try {
		res = await fetch(path, { ...options, headers })
	} catch {
		throw new ApiError(
			0,
			'Нет соединения с сервером. Проверьте интернет и попробуйте ещё раз.',
		)
	}

	let data: unknown = null
	const text = await res.text()
	if (text) {
		try {
			data = JSON.parse(text)
		} catch {
			// ответ не JSON — ниже вернём общий текст ошибки
		}
	}

	if (!res.ok) {
		const message =
			typeof data === 'object' &&
			data !== null &&
			'error' in data &&
			typeof (data as { error: unknown }).error === 'string'
				? (data as { error: string }).error
				: `Ошибка сервера (${res.status})`
		throw new ApiError(res.status, message)
	}

	return data as T
}

export const apiGet = <T>(path: string) => api<T>(path)

export const apiPost = <T>(path: string, body: unknown) =>
	api<T>(path, { method: 'POST', body: JSON.stringify(body) })

export const apiPatch = <T>(path: string, body: unknown) =>
	api<T>(path, { method: 'PATCH', body: JSON.stringify(body) })
