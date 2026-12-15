const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]'])

/**
 * Мок-авторизация разрешена только при трёх условиях:
 * 1) ALLOW_MOCK_AUTH=1 в .env;
 * 2) мы не на Vercel (VERCEL_ENV не production/preview);
 * 3) запрос пришёл на localhost.
 */
export function mockAuthAllowed(req: Request): boolean {
	const vercelEnv = process.env.VERCEL_ENV ?? 'development'
	const local = LOCAL_HOSTS.has(new URL(req.url).hostname)
	return (
		process.env.ALLOW_MOCK_AUTH === '1' && vercelEnv === 'development' && local
	)
}
