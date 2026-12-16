import { adminIds } from './auth.js'
import { sql } from './db.js'
import { newOrderText, statusChangedText } from './orders.js'
import type { OrderDto } from './orders.js'

const TIMEOUT_MS = 5000

function errorText(reason: unknown): string {
	if (reason instanceof Error) return reason.message
	return String(reason)
}

async function sendMessage(chatId: number, text: string): Promise<void> {
	const token = process.env.BOT_TOKEN
	if (!token) throw new Error('BOT_TOKEN не задан на сервере')

	const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({
			chat_id: chatId,
			text,
			disable_web_page_preview: true,
		}),
		signal: AbortSignal.timeout(TIMEOUT_MS),
	})

	if (!res.ok) {
		let description = ''
		try {
			const data = (await res.json()) as { description?: unknown }
			if (typeof data.description === 'string') {
				description = data.description
			}
		} catch {
			// тело ответа может быть не JSON
		}
		throw new Error(
			`Telegram API ${res.status}${description ? `: ${description}` : ''}`,
		)
	}
}

async function setNotifyError(
	orderId: number,
	message: string | null,
): Promise<void> {
	try {
		await sql`
			update orders
			set notify_error = ${message}
			where id = ${orderId}
		`
	} catch (e) {
		console.error('Не удалось сохранить notify_error', e)
	}
}

/** Новый заказ — всем операторам из ADMIN_IDS. Ошибки не ломают заказ. */
export async function notifyNewOrder(order: OrderDto): Promise<void> {
	if (!process.env.BOT_TOKEN) return

	const ids = adminIds()
	if (ids.length === 0) return

	const text = newOrderText(order)
	const results = await Promise.allSettled(ids.map(id => sendMessage(id, text)))

	const failures = results
		.filter(
			(result): result is PromiseRejectedResult => result.status === 'rejected',
		)
		.map(result => errorText(result.reason))

	if (failures.length === results.length) {
		await setNotifyError(
			order.id,
			`Не удалось отправить уведомление: ${failures.join('; ')}`.slice(0, 500),
		)
	} else {
		await setNotifyError(order.id, null)
	}
}

/** Смена статуса — клиенту. Ошибка складывается в notify_error. */
export async function notifyStatusChanged(order: OrderDto): Promise<void> {
	if (!process.env.BOT_TOKEN) return

	const chatId = Number(order.tgUserId)
	if (!Number.isSafeInteger(chatId) || chatId <= 0) return

	try {
		await sendMessage(chatId, statusChangedText(order))
		await setNotifyError(order.id, null)
	} catch (e) {
		await setNotifyError(
			order.id,
			`Не удалось отправить уведомление: ${errorText(e)}`.slice(0, 500),
		)
	}
}
