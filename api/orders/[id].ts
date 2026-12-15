import { authenticate } from '../../server/auth.js'
import { sql } from '../../server/db.js'
import { HttpError, parseId, readJson, withError } from '../../server/http.js'
import { loadOrder } from '../../server/orders.js'

export const GET = withError(async req => {
	const user = authenticate(req)
	const id = parseId(req)
	const order = await loadOrder(id)

	if (!order) throw new HttpError(404, 'Заказ не найден')
	if (!user.isAdmin && order.tgUserId !== String(user.id)) {
		throw new HttpError(404, 'Заказ не найден')
	}

	return Response.json({ order })
})

export const PATCH = withError(async req => {
	const user = authenticate(req)
	const id = parseId(req)
	const body = await readJson(req)

	if (body.status !== 'cancelled') {
		throw new HttpError(400, 'Клиент может только отменить заказ')
	}

	const order = await loadOrder(id)
	if (!order) throw new HttpError(404, 'Заказ не найден')
	if (order.tgUserId !== String(user.id)) {
		throw new HttpError(404, 'Заказ не найден')
	}
	if (order.status !== 'new') {
		throw new HttpError(409, 'Отменить можно только новый заказ')
	}

	const updatedRows = await sql`
		update orders
		set status = 'cancelled', updated_at = now()
		where id = ${id}
			and tg_user_id = ${user.id}
			and status = 'new'
		returning id
	`

	if (updatedRows.length === 0) {
		throw new HttpError(409, 'Заказ уже изменился, обновите страницу')
	}

	const updated = await loadOrder(id)
	if (!updated) throw new HttpError(404, 'Заказ не найден')

	return Response.json({ order: updated })
})
