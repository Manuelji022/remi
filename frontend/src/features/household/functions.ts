import { createServerFn } from '@tanstack/react-start'
import { getRequest, setResponseStatus } from '@tanstack/react-start/server'
import { authMiddleware } from '#/features/auth/middleware'
import {
  HOUSEHOLD_ERROR,
  parseHouseholdName,
  parseInvitationId,
  parseInvite,
} from '#/features/household/household'
import type { HouseholdKind } from '#/features/household/household'
import {
  cancelInvitation,
  invite,
  listInvitations,
} from '#/features/household/invitations'
import {
  HouseholdError,
  nameHousehold,
  readHousehold,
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
  .validator(parseHouseholdName)
  .handler(async ({ data, context }) => {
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
  .validator(parseInvite)
  .handler(async ({ data, context }) => {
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
