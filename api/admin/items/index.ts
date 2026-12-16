import { requireAdmin } from '../../../server/auth.js'
import { sql } from '../../../server/db.js'
import { readJson, withError } from '../../../server/http.js'
import { assertCategoryExists, parseItemCreate } from '../../../server/menu.js'

export const POST = withError(async req => {
	requireAdmin(req)
	const body = await readJson(req)
	const input = parseItemCreate(body)

	await assertCategoryExists(input.categoryId)

	const [item] = await sql`
		insert into menu_items (
			category_id, name, description, photo_url,
			price, is_available, is_hidden, sort
		)
		values (
			${input.categoryId}, ${input.name}, ${input.description},
			${input.photoUrl}, ${input.price}, ${input.isAvailable},
			${input.isHidden}, ${input.sort}
		)
		returning
			id,
			category_id as "categoryId",
			name,
			description,
			photo_url as "photoUrl",
			price,
			is_available as "isAvailable",
			is_hidden as "isHidden",
			sort
	`

	return Response.json({ item }, { status: 201 })
})
