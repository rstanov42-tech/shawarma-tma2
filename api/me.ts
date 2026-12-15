import { authenticate } from '../server/auth.js'
import { withError } from '../server/http.js'

export const GET = withError(async req => {
	const user = authenticate(req)
	return Response.json({
		user: { id: user.id, firstName: user.firstName, isAdmin: user.isAdmin },
	})
})
