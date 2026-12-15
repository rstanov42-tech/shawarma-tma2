import { useCallback, useEffect, useState } from 'react'
import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router'
import { api } from './api'
import { AuthContext, useAuth } from './auth'
import { ErrorScreen, Loading } from './components/LoadState'
import { Tabs } from './components/Tabs'
import { CartProvider } from './context/CartContext'
import { CartPage } from './pages/CartPage'
import { ItemPage } from './pages/ItemPage'
import { MenuPage } from './pages/MenuPage'
import { OrderPage } from './pages/OrderPage'
import type { User } from './types'

interface MeResponse {
	user: User
}

function MainLayout() {
	return (
		<div className='app'>
			<Tabs />
			<main className='page'>
				<Outlet />
			</main>
		</div>
	)
}

function InnerLayout() {
	return (
		<main className='page page-inner'>
			<Outlet />
		</main>
	)
}

function AdminRoute() {
	const user = useAuth()
	if (!user.isAdmin) return <Navigate to='/' replace />
	return <Outlet />
}

function OrdersStub() {
	return (
		<>
			<h1>Мои заказы</h1>
			<p className='hint'>Список заказов появится на этапе 9.</p>
		</>
	)
}

function AdminStub() {
	return (
		<>
			<h1>Оператор</h1>
			<p className='hint'>Панель оператора появится на этапе 10.</p>
		</>
	)
}

function App() {
	const [user, setUser] = useState<User | null>(null)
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
			<div className='page'>
				<Loading />
			</div>
		)
	}

	if (!user) {
		return (
			<div className='page'>
				<ErrorScreen
					message={error ?? 'Не удалось войти'}
					onRetry={() => {
						void loadMe()
					}}
				/>
			</div>
		)
	}

	return (
		<AuthContext.Provider value={user}>
			<CartProvider>
				<BrowserRouter>
					<Routes>
						<Route element={<MainLayout />}>
							<Route path='/' element={<MenuPage />} />
							<Route path='/orders' element={<OrdersStub />} />
							<Route element={<AdminRoute />}>
								<Route path='/admin' element={<AdminStub />} />
							</Route>
						</Route>
						<Route element={<InnerLayout />}>
							<Route path='/item/:id' element={<ItemPage />} />
							<Route path='/cart' element={<CartPage />} />
							<Route path='/orders/:id' element={<OrderPage />} />
						</Route>
						<Route path='*' element={<Navigate to='/' replace />} />
					</Routes>
				</BrowserRouter>
			</CartProvider>
		</AuthContext.Provider>
	)
}

export default App
