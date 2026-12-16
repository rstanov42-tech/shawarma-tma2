import { requireAdmin } from '../../../server/auth.js'
import { sql } from '../../../server/db.js'
import { readJson, withError } from '../../../server/http.js'
import { parseCategoryCreate } from '../../../server/menu.js'

export const POST = withError(async req => {
	requireAdmin(req)
	const body = await readJson(req)
	const input = parseCategoryCreate(body)

	const [category] = await sql`
		insert into categories (name, sort, is_hidden)
		values (${input.name}, ${input.sort}, ${input.isHidden})
		returning id, name, sort, is_hidden as "isHidden"
	`

	return Response.json({ category }, { status: 201 })
})
