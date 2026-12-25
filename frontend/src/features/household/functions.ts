import { createServerFn } from '@tanstack/react-start'
import { getRequest, setResponseStatus } from '@tanstack/react-start/server'
import { authMiddleware } from '#/features/auth/middleware'
import {
  HOUSEHOLD_ERROR,
  parseHouseholdId,
  parseHouseholdName,
  parseHouseholdRename,
  parseInvitationId,
  parseInviteRequest,
  parseMemberId,
} from '#/features/household/household'
import type { HouseholdKind } from '#/features/household/household'
import {
  acceptInvitation,
  cancelInvitation,
  declineInvitation,
  invite,
  listInvitations,
  listInvitationsFor,
  readInvitationFor,
} from '#/features/household/invitations'
import {
  HouseholdError,
  leaveForPersonalHousehold,
  nameHousehold,
  readHousehold,
  removeMember,
} from '#/features/household/store'

export const getHousehold = createServerFn({ method: 'GET' })
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    return readHousehold(context.householdId, context.userId)
  })

export const createHousehold = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .validator(parseHouseholdName)
  .handler(async ({ data, context }) => {
    await nameOrConflict(context.householdId, data.name, 'personal')
    return readHousehold(context.householdId, context.userId)
  })

export const renameHousehold = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .validator(parseHouseholdRename)
  .handler(async ({ data, context }) => {
    assertStillIn(data.householdId, context.householdId)
    await nameOrConflict(context.householdId, data.name, 'household')
    return readHousehold(context.householdId, context.userId)
  })

export const listHouseholdInvitations = createServerFn({ method: 'GET' })
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    return listInvitations(context.householdId)
  })

export const inviteToHousehold = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .validator(parseInviteRequest)
  .handler(async ({ data, context }) => {
    assertStillIn(data.householdId, context.householdId)
    return withStatus(
      invite(
        context.householdId,
        context.userId,
        data.email,
        getRequest().headers,
      ),
    )
  })

export const cancelHouseholdInvitation = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .validator(parseInvitationId)
  .handler(async ({ data, context }) => {
    await withStatus(cancelInvitation(context.householdId, data.id))
  })

export const listReceivedInvitations = createServerFn({ method: 'GET' })
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    return listInvitationsFor(context.userId)
  })

export const getReceivedInvitation = createServerFn({ method: 'GET' })
  .middleware([authMiddleware])
  .validator(parseInvitationId)
  .handler(async ({ data, context }) => {
    return withStatus(readInvitationFor(context.userId, data.id))
  })

export const acceptHouseholdInvitation = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .validator(parseInvitationId)
  .handler(async ({ data, context }) => {
    const householdId = await withStatus(
      acceptInvitation(context.userId, data.id),
    )
    return readHousehold(householdId, context.userId)
  })

export const declineHouseholdInvitation = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .validator(parseInvitationId)
  .handler(async ({ data, context }) => {
    await withStatus(declineInvitation(context.userId, data.id))
  })

export const leaveHousehold = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .validator(parseHouseholdId)
  .handler(async ({ data, context }) => {
    // The one the page shows, not the session's: a stale tab must not leave
    // another. The store refuses a household the caller is not in.
    const householdId = await withStatus(
      leaveForPersonalHousehold(data.householdId, context.userId),
    )
    return readHousehold(householdId, context.userId)
  })

export const removeHouseholdMember = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .validator(parseMemberId)
  .handler(async ({ data, context }) => {
    await withStatus(
      removeMember(context.householdId, context.userId, data.userId),
    )
    return readHousehold(context.householdId, context.userId)
  })

/** A stale tab shows a household the caller has moved out of: acting on the
 *  session's one instead would change the wrong household. */
function assertStillIn(shownId: string, currentId: string) {
  if (shownId === currentId) return
  setResponseStatus(404)
  throw new Error(HOUSEHOLD_ERROR.memberNotFound)
}

async function withStatus<T>(result: Promise<T>) {
  try {
    return await result
  } catch (error) {
    if (error instanceof HouseholdError) setResponseStatus(error.status)
    throw error
  }
}

async function nameOrConflict(
  householdId: string,
  name: string,
  expectedKind: HouseholdKind,
) {
  if (await nameHousehold(householdId, name, expectedKind)) return
  setResponseStatus(409)
  throw new Error(
    expectedKind === 'personal'
      ? HOUSEHOLD_ERROR.exists
      : HOUSEHOLD_ERROR.notCreated,
  )
}
