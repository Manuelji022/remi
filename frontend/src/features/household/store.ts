import '@tanstack/react-start/server-only'

import { randomUUID } from 'node:crypto'
import { and, asc, eq, sql } from 'drizzle-orm'
import { HOUSEHOLD_ERROR } from '#/features/household/household'
import type {
  Household,
  HouseholdErrorCode,
  HouseholdKind,
  HouseholdMember,
  HouseholdRole,
} from '#/features/household/household'
import { db, schema } from '#/shared/db'

export type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0]

const ERROR_STATUS: Partial<Record<HouseholdErrorCode, number>> = {
  [HOUSEHOLD_ERROR.emailNotVerified]: 403,
  [HOUSEHOLD_ERROR.notOwner]: 403,
  [HOUSEHOLD_ERROR.invitationNotFound]: 404,
  [HOUSEHOLD_ERROR.memberNotFound]: 404,
  [HOUSEHOLD_ERROR.invitationExpired]: 410,
  [HOUSEHOLD_ERROR.rateLimited]: 429,
  [HOUSEHOLD_ERROR.emailFailed]: 502,
}

export class HouseholdError extends Error {
  readonly status: number
  constructor(code: HouseholdErrorCode) {
    super(code)
    this.status = ERROR_STATUS[code] ?? 409
  }
}

// Lock order for every household transaction: user, then organizations (by id),
// then invitations. `no key update` still lets other rows reference the user.

/** Serializes membership changes of one user, and returns that user. */
export async function lockUser(tx: Transaction, userId: string) {
  const users = await tx
    .select()
    .from(schema.user)
    .where(eq(schema.user.id, userId))
    .for('no key update')
  return users.at(0)
}

export async function lockOrganization(
  tx: Transaction,
  organizationId: string,
  strength: 'update' | 'no key update' = 'no key update',
) {
  const organizations = await tx
    .select()
    .from(schema.organization)
    .where(eq(schema.organization.id, organizationId))
    .for(strength)
  return organizations.at(0)
}

export async function findMembership(
  executor: typeof db | Transaction,
  userId: string,
) {
  const memberships = await executor
    .select({
      organizationId: schema.member.organizationId,
      role: schema.member.role,
    })
    .from(schema.member)
    .where(eq(schema.member.userId, userId))
  return memberships.at(0)
}

/** Locks the household and re-checks that the caller is still in it. */
export async function lockOwnHousehold(
  tx: Transaction,
  householdId: string,
  userId: string,
) {
  const household = await lockOrganization(tx, householdId)
  const membership = await findMembership(tx, userId)
  if (!household || membership?.organizationId !== householdId) {
    throw new HouseholdError(HOUSEHOLD_ERROR.memberNotFound)
  }
  return { ...household, role: membership.role }
}

async function createPersonalHousehold(
  tx: Transaction,
  userId: string,
  name: string,
) {
  const id = randomUUID()
  const createdAt = new Date()
  await tx.insert(schema.organization).values({
    id,
    name,
    slug: id,
    kind: 'personal',
    createdAt,
  })
  await tx.insert(schema.member).values({
    id: randomUUID(),
    organizationId: id,
    userId,
    role: 'owner',
    createdAt,
  })
  return id
}

export async function ensurePersonalHousehold(userId: string, name: string) {
  return db.transaction(async (tx) => {
    // Serialize attempts for this user, including when there is no member row yet.
    await lockUser(tx, userId)
    const existing = await findMembership(tx, userId)
    return existing?.organizationId ?? createPersonalHousehold(tx, userId, name)
  })
}

// The household keeps the data. Pending invitations the departing member sent
// are cancelled, so they cannot be used to get back in.
async function moveToPersonalHousehold(
  tx: Transaction,
  householdId: string,
  user: { id: string; name: string },
) {
  await tx
    .delete(schema.member)
    .where(
      and(
        eq(schema.member.userId, user.id),
        eq(schema.member.organizationId, householdId),
      ),
    )
  await tx
    .update(schema.invitation)
    .set({ status: 'canceled' })
    .where(
      and(
        eq(schema.invitation.organizationId, householdId),
        eq(schema.invitation.inviterId, user.id),
        eq(schema.invitation.status, 'pending'),
      ),
    )
  return createPersonalHousehold(tx, user.id, user.name)
}

/** Returns the id of the fresh personal household of the member who left. */
export async function leaveForPersonalHousehold(
  householdId: string,
  userId: string,
) {
  return db.transaction(async (tx) => {
    const user = await lockUser(tx, userId)
    const household = await lockOwnHousehold(tx, householdId, userId)
    if (household.role === 'owner') {
      throw new HouseholdError(HOUSEHOLD_ERROR.ownerCannotLeave)
    }
    return moveToPersonalHousehold(tx, householdId, user!)
  })
}

function assertOwner(role: string | undefined) {
  if (role !== 'owner') throw new HouseholdError(HOUSEHOLD_ERROR.notOwner)
}

export async function removeMember(
  householdId: string,
  ownerId: string,
  userId: string,
) {
  await db.transaction(async (tx) => {
    // Only an owner gets to lock someone else's row.
    assertOwner((await findMembership(tx, ownerId))?.role)
    const user = await lockUser(tx, userId)
    const household = await lockOwnHousehold(tx, householdId, ownerId)
    assertOwner(household.role)
    if (userId === ownerId) {
      throw new HouseholdError(HOUSEHOLD_ERROR.cannotRemoveSelf)
    }
    const membership = await findMembership(tx, userId)
    if (!user || membership?.organizationId !== householdId) {
      throw new HouseholdError(HOUSEHOLD_ERROR.memberNotFound)
    }
    await moveToPersonalHousehold(tx, householdId, user)
  })
}

export async function readHousehold(
  householdId: string,
  userId: string,
): Promise<Household> {
  const rows = await db
    .select({
      name: schema.organization.name,
      kind: schema.organization.kind,
      userId: schema.user.id,
      userName: schema.user.name,
      email: schema.user.email,
      role: schema.member.role,
    })
    .from(schema.organization)
    .innerJoin(
      schema.member,
      eq(schema.member.organizationId, schema.organization.id),
    )
    .innerJoin(schema.user, eq(schema.user.id, schema.member.userId))
    .where(eq(schema.organization.id, householdId))
    .orderBy(
      sql`${schema.member.role} <> 'owner'`,
      asc(schema.member.createdAt),
      asc(schema.member.id),
    )

  const members = rows.map((row): HouseholdMember => ({
    userId: row.userId,
    name: row.userName,
    email: row.email,
    role: row.role as HouseholdRole,
  }))
  const caller = members.find((member) => member.userId === userId)
  if (!caller) throw new Error('Household membership not found')
  const { name, kind } = rows[0]
  return { id: householdId, name, kind, role: caller.role, members }
}

/** Names the household only while it is still of `expectedKind`. */
export async function nameHousehold(
  householdId: string,
  name: string,
  expectedKind: HouseholdKind,
) {
  const updated = await db
    .update(schema.organization)
    .set({ name, kind: 'household' })
    .where(
      and(
        eq(schema.organization.id, householdId),
        eq(schema.organization.kind, expectedKind),
      ),
    )
    .returning({ id: schema.organization.id })
  if (updated.length > 0) return
  throw new HouseholdError(
    expectedKind === 'personal'
      ? HOUSEHOLD_ERROR.exists
      : HOUSEHOLD_ERROR.notCreated,
  )
}
