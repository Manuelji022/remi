import { createServerFn } from '@tanstack/react-start'
import { setResponseStatus } from '@tanstack/react-start/server'
import { authMiddleware } from '#/features/auth/middleware'
import {
  HOUSEHOLD_ERROR,
  parseHouseholdName,
} from '#/features/household/household'
import type { HouseholdKind } from '#/features/household/household'
import { nameHousehold, readHousehold } from '#/features/household/store'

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
