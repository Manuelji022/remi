import '@tanstack/react-start/server-only'

import { randomUUID } from 'node:crypto'
import { eq } from 'drizzle-orm'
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
