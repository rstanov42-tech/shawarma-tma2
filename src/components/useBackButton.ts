import { useEffect } from 'react'
import { useNavigate } from 'react-router'
import { inTelegram, tg } from '../telegram'

/** Нативная кнопка «Назад» в Telegram. На главных вкладках не вызывать. */
export function useBackButton(enabled = true): void {
	const navigate = useNavigate()

	useEffect(() => {
		if (!inTelegram || !enabled) return

		const back = () => navigate(-1)
		tg.BackButton.show()
		tg.BackButton.onClick(back)

		return () => {
			tg.BackButton.offClick(back)
			tg.BackButton.hide()
		}
	}, [navigate, enabled])
}
