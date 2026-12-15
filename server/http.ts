export class HttpError extends Error {
	status: number

	constructor(status: number, message: string) {
		super(message)
		this.name = 'HttpError'
		this.status = status
	}
}

export type Handler = (req: Request) => Promise<Response>

export function withError(handler: Handler): Handler {
	return async (req: Request): Promise<Response> => {
		try {
			return await handler(req)
		} catch (error) {
			if (error instanceof HttpError) {
				return Response.json({ error: error.message }, { status: error.status })
			}
			console.error(error)
			return Response.json(
				{ error: 'Внутренняя ошибка сервера' },
				{ status: 500 },
			)
		}
	}
}

export async function readJson(req: Request): Promise<Record<string, unknown>> {
	let data: unknown
	try {
		data = await req.json()
	} catch {
		throw new HttpError(400, 'Некорректный JSON в запросе')
	}
	if (data === null || typeof data !== 'object' || Array.isArray(data)) {
		throw new HttpError(400, 'Ожидается JSON-объект')
	}
	return data as Record<string, unknown>
}

export function parseId(
	req: Request,
	message = 'Неверный идентификатор',
): number {
	const url = new URL(req.url)
	const raw =
		url.searchParams.get('id') ?? url.pathname.split('/').filter(Boolean).pop()
	const id = Number(raw)
	if (!Number.isInteger(id) || id <= 0) throw new HttpError(400, message)
	return id
}
