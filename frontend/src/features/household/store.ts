import '@tanstack/react-start/server-only'

import { randomUUID } from 'node:crypto'
import { and, asc, eq, sql } from 'drizzle-orm'
import type {
  Household,
  HouseholdKind,
  HouseholdMember,
  HouseholdRole,
} from '#/features/household/household'
import { db, schema } from '#/shared/db'

export async function ensurePersonalHousehold(userId: string, name: string) {
  return db.transaction(async (tx) => {
    // Serialize attempts for this user, including when there is no member row yet.
    await tx
      .select({ id: schema.user.id })
      .from(schema.user)
      .where(eq(schema.user.id, userId))
      .for('update')

    const memberships = await tx
      .select({ organizationId: schema.member.organizationId })
      .from(schema.member)
      .where(eq(schema.member.userId, userId))
    const existing = memberships.at(0)
    if (existing) return existing.organizationId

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
  return updated.length > 0
}
