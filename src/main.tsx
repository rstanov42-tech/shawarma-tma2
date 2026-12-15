import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { inTelegram, initTelegramApp } from './telegram'

async function start() {
	if (import.meta.env.DEV && !inTelegram) {
		const { setupMock } = await import('./dev/mock')
		setupMock()
	}

	initTelegramApp()

	createRoot(document.getElementById('root')!).render(
		<StrictMode>
			<App />
		</StrictMode>,
	)
}

void start()
