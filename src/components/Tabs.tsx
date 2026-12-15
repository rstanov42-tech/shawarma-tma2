import { NavLink } from 'react-router'
import { useAuth } from '../auth'

export function Tabs() {
	const user = useAuth()

	return (
		<nav className='tabs' aria-label='Основная навигация'>
			<NavLink
				to='/'
				end
				className={({ isActive }) => `tab${isActive ? ' active' : ''}`}
			>
				Меню
			</NavLink>
			<NavLink
				to='/orders'
				end
				className={({ isActive }) => `tab${isActive ? ' active' : ''}`}
			>
				Мои заказы
			</NavLink>
			{user.isAdmin && (
				<NavLink
					to='/admin'
					end
					className={({ isActive }) => `tab${isActive ? ' active' : ''}`}
				>
					Оператор
				</NavLink>
			)}
		</nav>
	)
}
