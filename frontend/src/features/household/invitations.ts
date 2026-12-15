import '@tanstack/react-start/server-only'

import { randomUUID } from 'node:crypto'
import { and, asc, eq, gt, sql } from 'drizzle-orm'
import { sendHouseholdInvitationEmail } from '#/features/auth/email'
import { resolveEmailLocale } from '#/features/auth/email-locale'
import {
  HOUSEHOLD_ERROR,
  HOUSEHOLD_INVITATION_DAILY_MAX,
  HOUSEHOLD_INVITATION_DAYS,
  HOUSEHOLD_MEMBER_MAX,
} from '#/features/household/household'
import type { HouseholdInvitation } from '#/features/household/household'
import { HouseholdError, lockOwnHousehold } from '#/features/household/store'
import { db, schema } from '#/shared/db'
import { getLocalizedPath } from '#/shared/i18n/locale'

const { invitation, member, user } = schema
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
        preferredLocale: user.preferredLocale,
      })
      .from(member)
      .innerJoin(user, eq(user.id, member.userId))
      .where(eq(member.organizationId, householdId))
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

    await tx
      .update(invitation)
      .set({ status: 'canceled' })
      .where(
        and(pendingIn(householdId), sql`lower(${invitation.email}) = ${email}`),
      )
    const pending = await tx.$count(invitation, pendingIn(householdId))
    if (members.length + pending >= HOUSEHOLD_MEMBER_MAX) {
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
    // The inviter is a member: lockOwnHousehold checked it.
    return {
      inviter: members.find((row) => row.id === inviterId)!,
      householdName: household.name,
    }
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
      .where(eq(invitation.id, id))
    throw new HouseholdError(HOUSEHOLD_ERROR.emailFailed)
  }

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
