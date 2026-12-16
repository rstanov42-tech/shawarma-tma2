# Шаверма — Telegram Mini App

Telegram Mini App для заказа шавермы: меню, корзина, оформление заказа, история и отмена заказов, админ-панель со сменой статусов и редактором меню, уведомления в Telegram.

Бот: `https://t.me/ВАШ_БОТ/app` (заменить на ссылку своего бота).
Репозиторий: `https://github.com/rstanov42-tech/shawarma-tma2`.

## Стек

- Vite + React 19 + TypeScript
- React Router (SPA-роутинг)
- Vercel Functions (`api/`)
- Neon Postgres (`@neondatabase/serverless`)
- Telegram WebApp SDK и проверка `initData` на сервере (`@tma.js/init-data-node`)

## Запуск локально

```bash
npm i
npx vercel link
npx vercel env pull .env
npm run db:migrate
npx vercel dev
```

Приложение откроется на `http://localhost:3000`.

Локальный мок Telegram (только при `ALLOW_MOCK_AUTH=1` и `VERCEL_ENV=development` на localhost):

- клиент: `http://localhost:3000/?mock=client`
- оператор: `http://localhost:3000/?mock=admin`
- выключить мок: `http://localhost:3000/?mock=off`

Для отладки на телефоне через туннель: отдельный тестовый бот, в локальном `.env` его `BOT_TOKEN` и `ALLOW_MOCK_AUTH=0`, затем `cloudflared tunnel --url http://localhost:3000`. Для eruda добавить `?eruda` к адресу (только в режиме разработки).

## Переменные окружения

| Переменная | Где нужна | Назначение |
|---|---|---|
| `BOT_TOKEN` | Production, Preview; локально при тесте уведомлений | Токен Telegram-бота (секрет) |
| `ADMIN_IDS` | Production, Preview; локально | Числовые Telegram ID операторов через запятую |
| `DATABASE_URL` | Neon подставляет сама | Подключение к Neon Postgres |
| `ALLOW_MOCK_AUTH` | Только локально (`1`) | Разрешает mock-авторизацию в dev. На Vercel не добавлять |

## API

| Метод | Путь | Доступ | Назначение |
|---|---|---|---|
| GET | `/api/me` | Авторизованный пользователь | Текущий пользователь и признак оператора |
| GET | `/api/menu` | Все | Меню; `?all=1` — для оператора (включая скрытые) |
| GET | `/api/orders` | Авторизованный пользователь | Свои заказы; `?scope=all` — все заказы для оператора |
| POST | `/api/orders` | Авторизованный пользователь | Создать заказ |
| GET | `/api/orders/:id` | Автор заказа или оператор | Детали заказа |
| PATCH | `/api/orders/:id` | Оператор / клиент | Смена статуса оператором; отмена своего заказа клиентом |
| POST | `/api/admin/categories` | Оператор | Создать категорию |
| PATCH | `/api/admin/categories/:id` | Оператор | Изменить категорию |
| POST | `/api/admin/items` | Оператор | Создать блюдо |
| PATCH | `/api/admin/items/:id` | Оператор | Изменить блюдо |

## Дополнительно

Бонусы: не реализованы.
