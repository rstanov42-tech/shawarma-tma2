import {
	createContext,
	useCallback,
	useContext,
	useEffect,
	useMemo,
	useState,
} from 'react'
import type { ReactNode } from 'react'

const STORAGE_KEY = 'cart'

type CartMap = Record<number, number>

interface CartContextValue {
	cart: CartMap
	count: number
	add: (itemId: number, qty?: number) => void
	setQty: (itemId: number, qty: number) => void
	remove: (itemId: number) => void
	clear: () => void
}

const CartContext = createContext<CartContextValue | null>(null)

function loadCart(): CartMap {
	try {
		const raw = localStorage.getItem(STORAGE_KEY)
		if (!raw) return {}
		const parsed: unknown = JSON.parse(raw)
		if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed))
			return {}
		const result: CartMap = {}
		for (const [key, value] of Object.entries(
			parsed as Record<string, unknown>,
		)) {
			const id = Number(key)
			if (
				Number.isInteger(id) &&
				id > 0 &&
				typeof value === 'number' &&
				Number.isInteger(value) &&
				value > 0 &&
				value <= 50
			) {
				result[id] = value
			}
		}
		return result
	} catch {
		return {}
	}
}

export function CartProvider({ children }: { children: ReactNode }) {
	const [cart, setCart] = useState<CartMap>(loadCart)

	useEffect(() => {
		try {
			localStorage.setItem(STORAGE_KEY, JSON.stringify(cart))
		} catch {
			// localStorage может быть недоступен
		}
	}, [cart])

	const add = useCallback((itemId: number, qty = 1) => {
		setCart(prev => ({
			...prev,
			[itemId]: Math.min(50, (prev[itemId] ?? 0) + qty),
		}))
	}, [])

	const setQty = useCallback((itemId: number, qty: number) => {
		setCart(prev => {
			const next = { ...prev }
			if (!Number.isFinite(qty) || qty <= 0) {
				delete next[itemId]
			} else {
				next[itemId] = Math.min(50, Math.floor(qty))
			}
			return next
		})
	}, [])

	const remove = useCallback((itemId: number) => {
		setCart(prev => {
			if (!(itemId in prev)) return prev
			const next = { ...prev }
			delete next[itemId]
			return next
		})
	}, [])

	const clear = useCallback(() => setCart({}), [])

	const count = useMemo(
		() => Object.values(cart).reduce((sum, qty) => sum + qty, 0),
		[cart],
	)

	const value = useMemo(
		() => ({ cart, count, add, setQty, remove, clear }),
		[cart, count, add, setQty, remove, clear],
	)

	return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart(): CartContextValue {
	const ctx = useContext(CartContext)
	if (!ctx) throw new Error('useCart вне CartProvider')
	return ctx
}
