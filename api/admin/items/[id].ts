import { requireAdmin } from '../../../server/auth.js'
import { sql } from '../../../server/db.js'
import {
	HttpError,
	parseId,
	readJson,
	withError,
} from '../../../server/http.js'
import { assertCategoryExists, parseItemPatch } from '../../../server/menu.js'

export const PATCH = withError(async req => {
	requireAdmin(req)
	const id = parseId(req)
	const body = await readJson(req)
	const patch = parseItemPatch(body)

	const [existing] = await sql`
		select
			category_id as "categoryId",
			name,
			description,
			photo_url as "photoUrl",
			price,
			is_available as "isAvailable",
			is_hidden as "isHidden",
			sort
		from menu_items
		where id = ${id}
	`
	if (!existing) throw new HttpError(404, 'Блюдо не найдено')

	if (patch.categoryId !== undefined) {
		await assertCategoryExists(patch.categoryId)
	}

	const [item] = await sql`
		update menu_items set
			category_id = ${patch.categoryId ?? existing.categoryId},
			name = ${patch.name ?? existing.name},
			description = ${patch.description ?? existing.description},
			photo_url = ${patch.photoUrl ?? existing.photoUrl},
			price = ${patch.price ?? existing.price},
			is_available = ${patch.isAvailable ?? existing.isAvailable},
			is_hidden = ${patch.isHidden ?? existing.isHidden},
			sort = ${patch.sort ?? existing.sort}
		where id = ${id}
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

	return Response.json({ item })
})
