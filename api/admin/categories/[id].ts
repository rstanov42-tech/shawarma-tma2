import { requireAdmin } from '../../../server/auth.js'
import { sql } from '../../../server/db.js'
import {
	HttpError,
	parseId,
	readJson,
	withError,
} from '../../../server/http.js'
import { parseCategoryPatch } from '../../../server/menu.js'

export const PATCH = withError(async req => {
	requireAdmin(req)
	const id = parseId(req)
	const body = await readJson(req)
	const patch = parseCategoryPatch(body)

	const [existing] = await sql`
		select id, name, sort, is_hidden as "isHidden"
		from categories
		where id = ${id}
	`
	if (!existing) throw new HttpError(404, 'Категория не найдена')

	const name = patch.name ?? existing.name
	const sort = patch.sort ?? existing.sort
	const isHidden = patch.isHidden ?? existing.isHidden

	const [category] = await sql`
		update categories
		set name = ${name}, sort = ${sort}, is_hidden = ${isHidden}
		where id = ${id}
		returning id, name, sort, is_hidden as "isHidden"
	`

	return Response.json({ category })
})
