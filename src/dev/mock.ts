import { devMock } from '../telegram'

type MockRole = 'client' | 'admin'

const USERS: Record<
	MockRole,
	{ id: number; first_name: string; username: string }
> = {
	client: { id: 111111, first_name: 'Клиент', username: 'client' },
	admin: { id: 999999, first_name: 'Оператор', username: 'operator' },
}

const ROLE_KEY = 'dev-mock-role'
const THEME_KEY = 'dev-mock-theme'

const THEME_VARS = [
	'--tg-theme-bg-color',
	'--tg-theme-text-color',
	'--tg-theme-hint-color',
	'--tg-theme-link-color',
	'--tg-theme-button-color',
	'--tg-theme-button-text-color',
	'--tg-theme-secondary-bg-color',
	'--tg-theme-section-separator-color',
	'--tg-theme-destructive-text-color',
] as const

const DARK_THEME: Record<string, string> = {
	'--tg-theme-bg-color': '#17212b',
	'--tg-theme-text-color': '#f5f5f5',
	'--tg-theme-hint-color': '#8a9aa9',
	'--tg-theme-link-color': '#6ab3f3',
	'--tg-theme-button-color': '#5288c1',
	'--tg-theme-button-text-color': '#ffffff',
	'--tg-theme-secondary-bg-color': '#232e3c',
	'--tg-theme-section-separator-color': '#2f3b4a',
	'--tg-theme-destructive-text-color': '#ff6b6b',
}

const LIGHT_THEME: Record<string, string> = {
	'--tg-theme-bg-color': '#ffffff',
	'--tg-theme-text-color': '#111111',
	'--tg-theme-hint-color': '#8a8a8e',
	'--tg-theme-link-color': '#2481cc',
	'--tg-theme-button-color': '#2481cc',
	'--tg-theme-button-text-color': '#ffffff',
	'--tg-theme-secondary-bg-color': '#f2f2f7',
	'--tg-theme-section-separator-color': '#e5e5ea',
	'--tg-theme-destructive-text-color': '#e53935',
}

function applyTheme(vars: Record<string, string>): void {
	for (const name of THEME_VARS) {
		document.documentElement.style.setProperty(name, vars[name])
	}
}

function clearTheme(): void {
	for (const name of THEME_VARS) {
		document.documentElement.style.removeProperty(name)
	}
}

/**
 * Включает мок по параметрам адреса:
 * ?mock=client | ?mock=admin | ?mock=off
 * &theme=dark | &theme=light | &theme=auto
 */
export function setupMock(): void {
	const params = new URLSearchParams(window.location.search)
	const fromQuery = params.get('mock')

	if (fromQuery === 'off') {
		sessionStorage.removeItem(ROLE_KEY)
		console.info('[mock] выключен')
	} else if (fromQuery === 'client' || fromQuery === 'admin') {
		sessionStorage.setItem(ROLE_KEY, fromQuery)
	}

	const stored = sessionStorage.getItem(ROLE_KEY)
	const role: MockRole | null =
		stored === 'client' || stored === 'admin' ? stored : null

	if (role) {
		devMock.user = USERS[role]
		console.info(`[mock] активен: ${role} (id ${devMock.user.id})`)
	} else {
		devMock.user = null
	}

	const themeParam = params.get('theme')
	if (themeParam === 'dark') {
		sessionStorage.setItem(THEME_KEY, 'dark')
		applyTheme(DARK_THEME)
	} else if (themeParam === 'light') {
		sessionStorage.setItem(THEME_KEY, 'light')
		applyTheme(LIGHT_THEME)
	} else if (themeParam === 'auto') {
		sessionStorage.removeItem(THEME_KEY)
		clearTheme()
	} else {
		const saved = sessionStorage.getItem(THEME_KEY)
		if (saved === 'dark') applyTheme(DARK_THEME)
		else if (saved === 'light') applyTheme(LIGHT_THEME)
		else clearTheme()
	}
}
