import { authenticate } from '../../server/auth.js'
import { sql } from '../../server/db.js'
import { HttpError, parseId, readJson, withError } from '../../server/http.js'
import { loadOrder, nextStatus, ORDER_STATUSES } from '../../server/orders.js'
import type { OrderStatus } from '../../server/orders.js'
import { notifyStatusChanged } from '../../server/telegram.js'

function parseStatus(value: unknown): OrderStatus {
	if (typeof value !== 'string') {
		throw new HttpError(400, 'Неизвестный статус заказа')
	}
	const status = ORDER_STATUSES.find(candidate => candidate === value)
	if (!status) throw new HttpError(400, 'Неизвестный статус заказа')
	return status
}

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
	const target = parseStatus(body.status)

	const order = await loadOrder(id)
	if (!order) throw new HttpError(404, 'Заказ не найден')

	if (!user.isAdmin && order.tgUserId !== String(user.id)) {
		throw new HttpError(404, 'Заказ не найден')
	}

	if (!user.isAdmin) {
		if (target !== 'cancelled') {
			throw new HttpError(403, 'Только оператор может менять статус заказа')
		}
		if (order.status !== 'new') {
			throw new HttpError(409, 'Отменить можно только новый заказ')
		}
	} else if (target === 'cancelled') {
		if (order.status === 'done' || order.status === 'cancelled') {
			throw new HttpError(409, 'Заказ уже закрыт')
		}
	} else if (nextStatus(order.status) !== target) {
		throw new HttpError(409, 'Этот переход статуса недоступен')
	}

	const updatedRows = user.isAdmin
		? await sql`
				update orders
				set status = ${target}, updated_at = now()
				where id = ${id}
					and status = ${order.status}
				returning id
			`
		: await sql`
				update orders
				set status = ${target}, updated_at = now()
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

	if (user.isAdmin) {
		await notifyStatusChanged(updated)
	}

	return Response.json({ order: updated })
})
