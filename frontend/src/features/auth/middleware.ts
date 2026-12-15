import { eq } from 'drizzle-orm'
import { createMiddleware } from '@tanstack/react-start'
import { getRequest, setResponseStatus } from '@tanstack/react-start/server'
import { auth } from '#/features/auth/auth'
import { ensurePersonalHousehold } from '#/features/household/store'
import { db, schema } from '#/shared/db'

export const authMiddleware = createMiddleware({ type: 'function' }).server(
  async ({ next }) => {
    const session = await auth.api.getSession({
      headers: getRequest().headers,
    })

    if (!session?.user.id) {
      setResponseStatus(401)
      throw new Error('Unauthorized')
    }

    const userId = session.user.id
    const memberships = await db
      .select({ householdId: schema.member.organizationId })
      .from(schema.member)
      .where(eq(schema.member.userId, userId))
    const householdId =
      memberships.at(0)?.householdId ??
      (await ensurePersonalHousehold(userId, session.user.name))

    return next({ context: { userId, householdId } })
  },
)
