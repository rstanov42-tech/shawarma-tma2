export function Loading({ text = 'Загрузка…' }: { text?: string }) {
	return (
		<div className='state-box'>
			<div className='spinner' aria-hidden='true' />
			<p className='hint'>{text}</p>
		</div>
	)
}

export function ErrorScreen({
	message,
	onRetry,
}: {
	message: string
	onRetry?: () => void
}) {
	return (
		<div className='state-box'>
			<p className='error-text'>{message}</p>
			{onRetry && (
				<button type='button' className='secondary-btn' onClick={onRetry}>
					Повторить
				</button>
			)}
		</div>
	)
}
