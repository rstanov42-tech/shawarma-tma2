export const tg = window.Telegram.WebApp

export const inTelegram = tg.initData !== ''

export const devMock: { user: { id: number; first_name: string } | null } = {
	user: null,
}

export function authHeader(): string | null {
	if (inTelegram) return `tma ${tg.initData}`
	if (import.meta.env.DEV && devMock.user) {
		return `mock ${encodeURIComponent(JSON.stringify(devMock.user))}`
	}
	return null
}

export function hapticImpact(
	style: 'light' | 'medium' | 'heavy' | 'rigid' | 'soft' = 'light',
): void {
	if (!inTelegram) return
	try {
		tg.HapticFeedback.impactOccurred(style)
	} catch {
		// старые версии Telegram не поддерживают
	}
}

export function hapticNotify(
	type: 'error' | 'success' | 'warning' = 'success',
): void {
	if (!inTelegram) return
	try {
		tg.HapticFeedback.notificationOccurred(type)
	} catch {
		// старые версии Telegram не поддерживают
	}
}

/** Открывает запрос контакта в Telegram. Возвращает телефон или null. */
export function requestContactPhone(): Promise<string | null> {
	if (!inTelegram) return Promise.resolve(null)
	return new Promise(resolve => {
		try {
			tg.requestContact((success, response) => {
				if (!success || response.status !== 'sent') {
					resolve(null)
					return
				}
				resolve(response.responseUnsafe.contact.phone_number || null)
			})
		} catch {
			resolve(null)
		}
	})
}

export function requestWriteAccess(): Promise<boolean> {
	if (!inTelegram) return Promise.resolve(false)
	return new Promise(resolve => {
		try {
			tg.requestWriteAccess(success => resolve(success))
		} catch {
			resolve(false)
		}
	})
}

export function showConfirm(message: string): Promise<boolean> {
	if (!inTelegram) return Promise.resolve(window.confirm(message))
	return new Promise(resolve => {
		tg.showConfirm(message, confirmed => resolve(confirmed))
	})
}
