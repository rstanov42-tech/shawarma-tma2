import { useEffect, useRef } from 'react'
import { inTelegram, tg } from '../telegram'

interface MainButtonProps {
	text: string
	onClick: () => void
	disabled?: boolean
	loading?: boolean
	hidden?: boolean
}

/**
 * В Telegram — нативная кнопка tg.MainButton.
 * Вне Telegram (мок/автотест) — обычная HTML-кнопка внизу экрана.
 */
export function MainButton({
	text,
	onClick,
	disabled = false,
	loading = false,
	hidden = false,
}: MainButtonProps) {
	// Всегда свежий обработчик без переподписки на каждый рендер.
	const cb = useRef(onClick)
	cb.current = onClick

	useEffect(() => {
		if (!inTelegram) return
		const mb = tg.MainButton
		const handler = () => cb.current()
		mb.onClick(handler)
		return () => {
			mb.offClick(handler)
			mb.hide()
		}
	}, [])

	useEffect(() => {
		if (!inTelegram) return
		const mb = tg.MainButton
		if (hidden) {
			mb.hide()
			return
		}
		mb.setText(text)
		mb.show()
		if (loading) {
			mb.showProgress()
			mb.disable()
		} else {
			mb.hideProgress()
			if (disabled) mb.disable()
			else mb.enable()
		}
	}, [text, disabled, loading, hidden])

	if (inTelegram || hidden) return null

	return (
		<div className='mock-main-button-wrap'>
			<button
				type='button'
				className='mock-main-button'
				onClick={onClick}
				disabled={disabled || loading}
			>
				{loading ? 'Отправляем…' : text}
			</button>
		</div>
	)
}
