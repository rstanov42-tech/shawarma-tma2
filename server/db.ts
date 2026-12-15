import { neon } from '@neondatabase/serverless'

const connectionString = process.env.DATABASE_URL
if (!connectionString) {
	throw new Error(
		'DATABASE_URL не задан. Проверьте .env (npx vercel env pull .env)',
	)
}

export const sql = neon(connectionString)
