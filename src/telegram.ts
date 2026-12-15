export const tg = window.Telegram.WebApp

/** true — открыто внутри Telegram (есть подписанные данные пользователя). */
export const inTelegram = tg.initData !== ''

/** ready() + expand(): сообщаем Telegram, что приложение загрузилось, и раскрываем окно. */
export function initTelegramApp(): void {
	tg.ready()
	tg.expand()
}
