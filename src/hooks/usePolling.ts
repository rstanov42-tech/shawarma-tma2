import { useCallback, useEffect, useRef, useState } from 'react'

type IntervalOption<T> = number | null | ((data: T) => number | null)

export function usePolling<T>(
	loader: () => Promise<T>,
	intervalMs?: IntervalOption<T>,
) {
	const loaderRef = useRef(loader)
	loaderRef.current = loader

	const [data, setData] = useState<T | null>(null)
	const [loading, setLoading] = useState(true)
	const [error, setError] = useState<string | null>(null)

	const mountedRef = useRef(true)
	const requestIdRef = useRef(0)
	const hasDataRef = useRef(false)

	useEffect(() => {
		mountedRef.current = true
		return () => {
			mountedRef.current = false
		}
	}, [])

	const load = useCallback(async (silent: boolean) => {
		const requestId = ++requestIdRef.current
		if (!silent) setLoading(true)
		try {
			const result = await loaderRef.current()
			if (!mountedRef.current || requestId !== requestIdRef.current) return
			hasDataRef.current = true
			setData(result)
			setError(null)
		} catch (e) {
			if (!mountedRef.current || requestId !== requestIdRef.current) return
			setError(e instanceof Error ? e.message : 'Не удалось загрузить данные')
		} finally {
			if (mountedRef.current && requestId === requestIdRef.current)
				setLoading(false)
		}
	}, [])

	const reload = useCallback(() => {
		void load(hasDataRef.current)
	}, [load])

	useEffect(() => {
		void load(false)
	}, [load])

	const interval =
		typeof intervalMs === 'function'
			? data === null
				? null
				: intervalMs(data)
			: intervalMs

	useEffect(() => {
		if (!interval || interval <= 0) return

		const timer = window.setInterval(() => {
			if (document.visibilityState === 'visible') void load(true)
		}, interval)

		const onVisibility = () => {
			if (document.visibilityState === 'visible') void load(true)
		}
		document.addEventListener('visibilitychange', onVisibility)

		return () => {
			window.clearInterval(timer)
			document.removeEventListener('visibilitychange', onVisibility)
		}
	}, [interval, load])

	return { data, loading, error, reload }
}
