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
