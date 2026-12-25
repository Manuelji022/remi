import '@tanstack/react-start/server-only'

import { randomUUID } from 'node:crypto'
import { and, asc, countDistinct, eq, gt, lt, ne, sql } from 'drizzle-orm'
import type { SQL } from 'drizzle-orm'
import { alias } from 'drizzle-orm/pg-core'
import { sendHouseholdInvitationEmail } from '#/features/auth/email'
import { resolveEmailLocale } from '#/features/auth/email-locale'
import {
  HOUSEHOLD_ERROR,
  HOUSEHOLD_INVITATION_DAILY_MAX,
  HOUSEHOLD_INVITATION_DAYS,
  HOUSEHOLD_MEMBER_MAX,
} from '#/features/household/household'
import type {
  HouseholdInvitation,
  ReceivedInvitation,
} from '#/features/household/household'
import {
  HouseholdError,
  findMembership,
  lockOrganization,
  lockOwnHousehold,
  lockUser,
} from '#/features/household/store'
import type { Transaction } from '#/features/household/store'
import { db, schema } from '#/shared/db'
import { getLocalizedPath } from '#/shared/i18n/locale'

const { invitation, member, organization, recipe, user, weeklyMenu } = schema
const invitedBy = alias(user, 'invited_by')
const DAY_MS = 24 * 60 * 60 * 1000

function pendingIn(householdId: string) {
  return and(
    eq(invitation.organizationId, householdId),
    eq(invitation.status, 'pending'),
    gt(invitation.expiresAt, new Date()),
  )
}

export async function listInvitations(
  householdId: string,
): Promise<HouseholdInvitation[]> {
  const rows = await db
    .select({
      id: invitation.id,
      email: invitation.email,
      expiresAt: invitation.expiresAt,
      invitedBy: user.name,
    })
    .from(invitation)
    .innerJoin(user, eq(user.id, invitation.inviterId))
    .where(pendingIn(householdId))
    .orderBy(asc(invitation.createdAt), asc(invitation.id))
  return rows.map((row) => ({
    ...row,
    expiresAt: row.expiresAt.toISOString(),
  }))
}

/** Records the invitation and emails its link. `email` is already normalized. */
export async function invite(
  householdId: string,
  inviterId: string,
  email: string,
  headers: Headers,
): Promise<HouseholdInvitation> {
  const id = randomUUID()
  const createdAt = new Date()
  const expiresAt = new Date(
    createdAt.getTime() + HOUSEHOLD_INVITATION_DAYS * DAY_MS,
  )

  const { inviter, householdName } = await db.transaction(async (tx) => {
    const household = await lockOwnHousehold(tx, householdId, inviterId)
    if (household.kind !== 'household') {
      throw new HouseholdError(HOUSEHOLD_ERROR.notCreated)
    }
    const members = await tx
      .select({
        id: user.id,
        name: user.name,
        email: user.email,
        emailVerified: user.emailVerified,
        preferredLocale: user.preferredLocale,
      })
      .from(member)
      .innerJoin(user, eq(user.id, member.userId))
      .where(eq(member.organizationId, householdId))
    // The inviter is a member: lockOwnHousehold checked it.
    const sender = members.find((row) => row.id === inviterId)!
    if (!sender.emailVerified) {
      throw new HouseholdError(HOUSEHOLD_ERROR.emailNotVerified)
    }
    if (members.some((row) => row.email.toLowerCase() === email)) {
      throw new HouseholdError(HOUSEHOLD_ERROR.alreadyMember)
    }

    const createdToday = await tx.$count(
      invitation,
      and(
        eq(invitation.organizationId, householdId),
        gt(invitation.createdAt, new Date(createdAt.getTime() - DAY_MS)),
      ),
    )
    if (createdToday >= HOUSEHOLD_INVITATION_DAILY_MAX) {
      throw new HouseholdError(HOUSEHOLD_ERROR.rateLimited)
    }

    // An earlier invitation to this address stays valid until the new email is
    // out, and does not take a second place.
    const [pending] = await tx
      .select({ total: countDistinct(invitation.email) })
      .from(invitation)
      .where(and(pendingIn(householdId), ne(invitation.email, email)))
    if (members.length + pending.total >= HOUSEHOLD_MEMBER_MAX) {
      throw new HouseholdError(HOUSEHOLD_ERROR.full)
    }

    await tx.insert(invitation).values({
      id,
      organizationId: householdId,
      email,
      role: 'member',
      inviterId,
      createdAt,
      expiresAt,
    })
    return { inviter: sender, householdName: household.name }
  })

  // Sent after commit, so the link never points at a rolled back invitation.
  try {
    const locale = resolveEmailLocale(inviter, headers)
    const path = getLocalizedPath(`/household/invitation/${id}`, locale)
    await sendHouseholdInvitationEmail({
      appName: 'Remi',
      to: email,
      locale,
      url: new URL(path, process.env.BETTER_AUTH_URL).href,
      inviterName: inviter.name,
      householdName,
    })
  } catch (error) {
    console.error(error)
    await db
      .update(invitation)
      .set({ status: 'canceled' })
      // Not if it was answered while the email was failing.
      .where(and(eq(invitation.id, id), eq(invitation.status, 'pending')))
    throw new HouseholdError(HOUSEHOLD_ERROR.emailFailed)
  }

  // Only older ones, so concurrent re-invites cannot cancel each other.
  await db
    .update(invitation)
    .set({ status: 'canceled' })
    .where(
      and(
        pendingIn(householdId),
        eq(invitation.email, email),
        lt(invitation.createdAt, createdAt),
      ),
    )

  return {
    id,
    email,
    expiresAt: expiresAt.toISOString(),
    invitedBy: inviter.name,
  }
}

export async function cancelInvitation(householdId: string, id: string) {
  const canceled = await db
    .update(invitation)
    .set({ status: 'canceled' })
    .where(
      and(
        eq(invitation.id, id),
        eq(invitation.organizationId, householdId),
        eq(invitation.status, 'pending'),
      ),
    )
    .returning({ id: invitation.id })
  if (canceled.length === 0) {
    throw new HouseholdError(HOUSEHOLD_ERROR.invitationNotFound)
  }
}

// Only invitations sent to the user's own, verified address. Anything else
// answers exactly like a missing invitation.
function selectReceived(
  executor: typeof db | Transaction,
  userId: string,
  filter: SQL | undefined,
) {
  return executor
    .select({
      id: invitation.id,
      householdId: invitation.organizationId,
      householdName: organization.name,
      invitedBy: invitedBy.name,
      status: invitation.status,
      expiresAt: invitation.expiresAt,
    })
    .from(invitation)
    .innerJoin(
      user,
      and(
        eq(user.id, userId),
        eq(user.emailVerified, true),
        // Stored normalized, so the column stays usable by its index.
        eq(invitation.email, sql`lower(${user.email})`),
      ),
    )
    .innerJoin(organization, eq(organization.id, invitation.organizationId))
    .innerJoin(invitedBy, eq(invitedBy.id, invitation.inviterId))
    .where(filter)
    .orderBy(asc(invitation.createdAt), asc(invitation.id))
}

async function findReceived(
  userId: string,
  id: string,
  executor: typeof db | Transaction = db,
) {
  const rows = await selectReceived(executor, userId, eq(invitation.id, id))
  const found = rows.at(0)
  if (!found) throw new HouseholdError(HOUSEHOLD_ERROR.invitationNotFound)
  return found
}

function assertOpen(found: { status: string; expiresAt: Date }) {
  if (found.status !== 'pending') {
    throw new HouseholdError(HOUSEHOLD_ERROR.invitationClosed)
  }
  if (found.expiresAt <= new Date()) {
    throw new HouseholdError(HOUSEHOLD_ERROR.invitationExpired)
  }
}

// Only someone alone in their household can bring its data to another one.
async function isAlone(executor: typeof db | Transaction, householdId: string) {
  const members = await executor.$count(
    member,
    eq(member.organizationId, householdId),
  )
  return members === 1
}

/** What accepting would move and delete: nothing while others share it. */
async function countDataToMove(userId: string) {
  // Every user has a membership: the auth middleware ensures it.
  const own = (await findMembership(db, userId))!.organizationId
  if (!(await isAlone(db, own))) {
    return { recipesToMove: 0, menusToDiscard: 0 }
  }
  return {
    recipesToMove: await db.$count(recipe, eq(recipe.organizationId, own)),
    menusToDiscard: await db.$count(
      weeklyMenu,
      eq(weeklyMenu.organizationId, own),
    ),
  }
}

function toReceived(
  found: Awaited<ReturnType<typeof findReceived>>,
  counts: Awaited<ReturnType<typeof countDataToMove>>,
): ReceivedInvitation {
  return {
    id: found.id,
    householdName: found.householdName,
    invitedBy: found.invitedBy,
    expiresAt: found.expiresAt.toISOString(),
    ...counts,
  }
}

export async function listInvitationsFor(
  userId: string,
): Promise<ReceivedInvitation[]> {
  const rows = await selectReceived(
    db,
    userId,
    and(eq(invitation.status, 'pending'), gt(invitation.expiresAt, new Date())),
  )
  const counts = await countDataToMove(userId)
  return rows.map((row) => toReceived(row, counts))
}

export async function readInvitationFor(
  userId: string,
  id: string,
): Promise<ReceivedInvitation> {
  const found = await findReceived(userId, id)
  assertOpen(found)
  return toReceived(found, await countDataToMove(userId))
}

export async function declineInvitation(userId: string, id: string) {
  assertOpen(await findReceived(userId, id))
  const declined = await db
    .update(invitation)
    .set({ status: 'rejected' })
    .where(and(eq(invitation.id, id), eq(invitation.status, 'pending')))
    .returning({ id: invitation.id })
  if (declined.length === 0) {
    throw new HouseholdError(HOUSEHOLD_ERROR.invitationClosed)
  }
}

/**
 * Moves the invitee into the household in one transaction: their recipes go
 * with them; their weekly menus and the household they were alone in are
 * deleted, along with its invitations.
 * Returns the household id.
 */
export async function acceptInvitation(userId: string, id: string) {
  // Answers 404 before any lock, and says which household to lock.
  const { householdId } = await findReceived(userId, id)

  await db.transaction(async (tx) => {
    await lockUser(tx, userId)
    // Every user has a membership: the auth middleware ensures it.
    const own = (await findMembership(tx, userId))!.organizationId
    // `update` on the caller's organization also blocks new rows that reference
    // it, so no recipe can be added between the move and the delete.
    const kinds = new Map<string, string | undefined>()
    for (const organizationId of [own, householdId].sort()) {
      const strength = organizationId === own ? 'update' : 'no key update'
      const locked = await lockOrganization(tx, organizationId, strength)
      kinds.set(organizationId, locked?.kind)
    }
    // Lock the invitation, then check again: it may have changed meanwhile.
    const [{ email }] = await tx
      .select({ email: invitation.email })
      .from(invitation)
      .where(eq(invitation.id, id))
      .for('update')
    assertOpen(await findReceived(userId, id, tx))
    // Never the target itself: accepting deletes the caller's household.
    if (own === householdId || !(await isAlone(tx, own))) {
      throw new HouseholdError(HOUSEHOLD_ERROR.alreadyInHousehold)
    }
    if (kinds.get(householdId) !== 'household') {
      throw new HouseholdError(HOUSEHOLD_ERROR.invitationClosed)
    }
    const members = await tx.$count(
      member,
      eq(member.organizationId, householdId),
    )
    if (members >= HOUSEHOLD_MEMBER_MAX) {
      throw new HouseholdError(HOUSEHOLD_ERROR.full)
    }

    // Menus first: their days reference recipes of the same organization.
    await tx.delete(weeklyMenu).where(eq(weeklyMenu.organizationId, own))
    await tx
      .update(recipe)
      .set({ organizationId: householdId })
      .where(eq(recipe.organizationId, own))
    await tx.delete(organization).where(eq(organization.id, own))
    await tx.insert(member).values({
      id: randomUUID(),
      organizationId: householdId,
      userId,
      role: 'member',
      createdAt: new Date(),
    })
    await tx
      .update(invitation)
      .set({ status: 'accepted' })
      .where(eq(invitation.id, id))
    // A re-invite may still be on its way: it must not outlive the join.
    await tx
      .update(invitation)
      .set({ status: 'canceled' })
      .where(
        and(
          eq(invitation.organizationId, householdId),
          eq(invitation.email, email),
          eq(invitation.status, 'pending'),
        ),
      )
  })

  return householdId
}
