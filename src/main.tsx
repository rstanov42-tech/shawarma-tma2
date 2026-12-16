import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { inTelegram, tg } from './telegram'

async function start() {
	if (import.meta.env.DEV && new URLSearchParams(location.search).has('eruda')) {
		const { default: eruda } = await import('eruda')
		eruda.init()
	}

	if (import.meta.env.DEV && !inTelegram) {
		const { setupMock } = await import('./dev/mock')
		setupMock()
	}

	tg.ready()
	tg.expand()

	createRoot(document.getElementById('root')!).render(
		<StrictMode>
			<App />
		</StrictMode>,
	)
}

void start()
