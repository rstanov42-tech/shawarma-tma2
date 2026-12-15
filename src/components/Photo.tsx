import { useState } from 'react'

interface PhotoProps {
	src: string
	alt: string
	className?: string
}

export function Photo({ src, alt, className = '' }: PhotoProps) {
	const [failed, setFailed] = useState(false)
	const showImage = src.trim() !== '' && !failed

	return (
		<div className={`photo ${className}`.trim()}>
			{showImage ? (
				<img
					src={src}
					alt={alt}
					loading='lazy'
					onError={() => setFailed(true)}
				/>
			) : (
				<span className='photo-fallback' aria-hidden='true'>
					🍽️
				</span>
			)}
		</div>
	)
}
