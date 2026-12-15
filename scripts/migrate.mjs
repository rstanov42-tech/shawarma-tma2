import { readdir, readFile } from 'node:fs/promises'
import { Pool } from '@neondatabase/serverless'

const connectionString =
	process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL
if (!connectionString) {
	console.error('DATABASE_URL не задан. Проверьте .env')
	process.exit(1)
}

const pool = new Pool({ connectionString })
const client = await pool.connect()

try {
	await client.query(`
    create table if not exists schema_migrations (
      name text primary key,
      applied_at timestamptz not null default now()
    )
  `)

	const files = (await readdir('db/migrations'))
		.filter(f => f.endsWith('.sql'))
		.sort()
	const { rows } = await client.query('select name from schema_migrations')
	const applied = new Set(rows.map(r => r.name))

	for (const file of files) {
		if (applied.has(file)) {
			console.log(`уже применена: ${file}`)
			continue
		}
		const sqlText = await readFile(`db/migrations/${file}`, 'utf8')
		await client.query('begin')
		try {
			await client.query(sqlText)
			await client.query('insert into schema_migrations (name) values ($1)', [
				file,
			])
			await client.query('commit')
			console.log(`применена ${file}`)
		} catch (error) {
			await client.query('rollback')
			throw error
		}
	}

	if (process.argv.includes('--seed')) {
		const { rows: countRows } = await client.query(
			'select count(*)::int as count from categories',
		)
		if (countRows[0].count > 0) {
			console.log('тестовые данные уже есть — seed пропущен')
		} else {
			const seed = await readFile('db/seed.sql', 'utf8')
			await client.query('begin')
			try {
				await client.query(seed)
				await client.query('commit')
				console.log('тестовые данные добавлены')
			} catch (error) {
				await client.query('rollback')
				throw error
			}
		}
	}
} finally {
	client.release()
	await pool.end()
}
