import { useNavigate } from 'react-router'
import { inTelegram } from '../telegram'

export function MockBack() {
	const navigate = useNavigate()
	if (inTelegram) return null

	return (
		<button type='button' className='mock-back' onClick={() => navigate(-1)}>
			← Назад
		</button>
	)
}
