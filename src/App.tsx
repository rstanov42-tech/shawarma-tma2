import { useCallback, useEffect, useState } from 'react'
import { api } from './api'

interface MeResponse {
	user: { id: number; firstName: string; isAdmin: boolean }
}

function App() {
	const [user, setUser] = useState<MeResponse['user'] | null>(null)
	const [loading, setLoading] = useState(true)
	const [error, setError] = useState<string | null>(null)

	const loadMe = useCallback(async () => {
		setLoading(true)
		setError(null)
		try {
			const data = await api<MeResponse>('/api/me')
			setUser(data.user)
		} catch (e) {
			setError(e instanceof Error ? e.message : 'Не удалось войти')
		} finally {
			setLoading(false)
		}
	}, [])

	useEffect(() => {
		void loadMe()
	}, [loadMe])

	if (!user && loading) {
		return (
			<main style={{ padding: 16 }}>
				<p>Загрузка…</p>
			</main>
		)
	}

	if (!user) {
		return (
			<main style={{ padding: 16 }}>
				<p>{error ?? 'Не удалось войти'}</p>
				<button
					type='button'
					onClick={() => {
						void loadMe()
					}}
				>
					Повторить
				</button>
			</main>
		)
	}

	return (
		<main style={{ padding: 16 }}>
			<h1>Шаверма</h1>
			<p>Привет, {user.firstName}!</p>
			<p>Роль: {user.isAdmin ? 'оператор' : 'клиент'}</p>
			<nav style={{ display: 'flex', gap: 12 }}>
				<span>Меню</span>
				<span>Мои заказы</span>
				{user.isAdmin && <span>Оператор</span>}
			</nav>
		</main>
	)
}

export default App
