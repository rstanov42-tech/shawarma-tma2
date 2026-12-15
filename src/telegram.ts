export const tg = window.Telegram.WebApp

export const inTelegram = tg.initData !== ''

export function initTelegramApp(): void {
	tg.ready()
	tg.expand()
}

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
