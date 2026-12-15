import { useState } from 'react'
import { MainButton } from './components/MainButton'

function App() {
	const [count, setCount] = useState(0)

	return (
		<main style={{ padding: 16, paddingBottom: 96 }}>
			<h1>Шаверма</h1>
			<p>Нажатий: {count}</p>
			<MainButton
				text={`Нажми меня · ${count}`}
				onClick={() => setCount(c => c + 1)}
			/>
		</main>
	)
}

export default App
