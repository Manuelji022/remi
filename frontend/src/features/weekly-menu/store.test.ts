import { readFileSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { eq } from 'drizzle-orm'
import { afterAll, describe, expect, it, vi } from 'vitest'
import {
  MenuInputError,
  applySchedule,
  emptyMenu,
} from '#/features/weekly-menu/week'

vi.mock('#/shared/db', async () => {
  const { PGlite } = await import('@electric-sql/pglite')
  const { drizzle } = await import('drizzle-orm/pglite')
  const schema = await import('#/shared/db/schema')
  const migrationsDir = join(
    dirname(fileURLToPath(import.meta.url)),
    '../../../drizzle',
  )
  const client = new PGlite()
  const files = readdirSync(migrationsDir)
    .filter((name) => name.endsWith('.sql'))
    .sort()

  for (const name of files) {
    const sql = readFileSync(join(migrationsDir, name), 'utf8')
    for (const statement of sql.split('--> statement-breakpoint')) {
      const trimmed = statement.trim()
      if (trimmed) await client.exec(trimmed)
    }
  }

  return { db: drizzle(client, { schema }), schema }
})

const { db, schema } = await import('#/shared/db')
const { loadMenuWeekForUser, saveMenuWeekForUser } =
  await import('#/features/weekly-menu/store')

describe('menu week store', () => {
  const ownerId = crypto.randomUUID()
  const otherId = crypto.randomUUID()

  afterAll(async () => {
    await db.delete(schema.user).where(eq(schema.user.id, ownerId))
    await db.delete(schema.user).where(eq(schema.user.id, otherId))
  })

  it('saves the current week and the prior week for the owner only', async () => {
    await insertUser(ownerId)
    await insertUser(otherId)

    const current = applySchedule(emptyMenu('2026-09-28'), {
      dayContexts: { Monday: 'office' },
      planningScopes: { Monday: 'dinner' },
    })
    const prior = applySchedule(emptyMenu('2026-09-21'), {
      dayContexts: { Tuesday: 'eatOut' },
      planningScopes: { Tuesday: 'lunch' },
    })
    const pastaId = crypto.randomUUID()

    await db.insert(schema.recipe).values({
      id: pastaId,
      userId: ownerId,
      name: 'Lemon pasta',
      slots: ['dinner'],
    })
    current.days.Monday.dinnerRecipeId = pastaId

    const saved = await saveMenuWeekForUser(ownerId, current)
    await saveMenuWeekForUser(ownerId, current)
    await saveMenuWeekForUser(ownerId, prior)

    expect(saved.menu.days.Monday).toEqual({
      context: 'office',
      scope: 'dinner',
      lunchRecipeId: null,
      dinnerRecipeId: pastaId,
    })
    expect(saved.hasSavedMenu).toBe(true)
    expect(saved.recipeNames).toEqual({ [pastaId]: 'Lemon pasta' })

    const loadedCurrent = await loadMenuWeekForUser(ownerId, '2026-09-28')
    const loadedPrior = await loadMenuWeekForUser(ownerId, '2026-09-21')
    const otherCurrent = await loadMenuWeekForUser(otherId, '2026-09-28')

    expect(loadedCurrent.menu.days.Monday.dinnerRecipeId).toBe(pastaId)
    expect(loadedCurrent.hasSavedMenu).toBe(true)
    expect(loadedCurrent.recipeNames[pastaId]).toBe('Lemon pasta')
    expect(loadedPrior.menu.days.Tuesday).toEqual({
      context: 'eatOut',
      scope: 'lunch',
      lunchRecipeId: null,
      dinnerRecipeId: null,
    })
    expect(loadedPrior.menu.days.Monday.context).toBeNull()
    expect(otherCurrent.menu.days.Monday).toEqual({
      context: null,
      scope: 'both',
      lunchRecipeId: null,
      dinnerRecipeId: null,
    })
    expect(otherCurrent.hasSavedMenu).toBe(false)

    const ownerWeeks = await db
      .select({ weekStart: schema.weeklyMenu.weekStart })
      .from(schema.weeklyMenu)
      .where(eq(schema.weeklyMenu.userId, ownerId))
    expect(ownerWeeks.map((week) => week.weekStart).sort()).toEqual([
      '2026-09-21',
      '2026-09-28',
    ])

    const stolen = applySchedule(emptyMenu('2026-09-28'), {
      dayContexts: { Monday: 'office' },
      planningScopes: { Monday: 'dinner' },
    })
    stolen.days.Monday.dinnerRecipeId = pastaId
    await expect(saveMenuWeekForUser(otherId, stolen)).rejects.toBeInstanceOf(
      MenuInputError,
    )
    expect(
      (await loadMenuWeekForUser(ownerId, '2026-09-28')).menu.days.Monday
        .dinnerRecipeId,
    ).toBe(pastaId)

    const soupId = crypto.randomUUID()
    await db.insert(schema.recipe).values({
      id: soupId,
      userId: ownerId,
      name: 'Tomato soup',
      slots: ['lunch'],
    })
    const mismatched = emptyMenu('2026-10-05')
    mismatched.days.Tuesday.dinnerRecipeId = soupId
    await expect(
      saveMenuWeekForUser(ownerId, mismatched),
    ).rejects.toBeInstanceOf(MenuInputError)

    const repeated = emptyMenu('2026-10-05')
    repeated.days.Monday = {
      context: 'office',
      scope: 'dinner',
      lunchRecipeId: null,
      dinnerRecipeId: pastaId,
    }
    repeated.days.Tuesday.dinnerRecipeId = pastaId
    const repeatedSaved = await saveMenuWeekForUser(ownerId, repeated)
    expect(repeatedSaved.menu.days.Monday.dinnerRecipeId).toBe(pastaId)
    expect(repeatedSaved.menu.days.Tuesday.dinnerRecipeId).toBe(pastaId)

    await db.delete(schema.recipe).where(eq(schema.recipe.id, pastaId))
    expect(
      (await loadMenuWeekForUser(ownerId, '2026-09-28')).menu.days.Monday
        .dinnerRecipeId,
    ).toBeNull()
  })

  it('enforces weekly-menu integrity constraints in the database', async () => {
    const constraintOwnerId = crypto.randomUUID()
    const foreignOwnerId = crypto.randomUUID()
    const weeklyMenuId = crypto.randomUUID()
    const dinnerRecipeId = crypto.randomUUID()

    await insertUser(constraintOwnerId)
    await insertUser(foreignOwnerId)
    await db.insert(schema.weeklyMenu).values({
      id: weeklyMenuId,
      userId: constraintOwnerId,
      weekStart: '2030-01-07',
    })

    for (const slots of [[], ['lunch', 'lunch'], ['breakfast']]) {
      await expect(
        db.insert(schema.recipe).values({
          id: crypto.randomUUID(),
          userId: constraintOwnerId,
          name: 'Invalid slots',
          slots,
        }),
      ).rejects.toThrow()
    }

    await db.insert(schema.recipe).values({
      id: dinnerRecipeId,
      userId: constraintOwnerId,
      name: 'Dinner recipe',
      slots: ['dinner'],
    })

    const baseDay = {
      id: crypto.randomUUID(),
      weeklyMenuId,
      userId: constraintOwnerId,
      day: 'Monday',
      scope: 'both',
    }

    await expect(
      db.insert(schema.weeklyMenuDay).values({ ...baseDay, day: 'Funday' }),
    ).rejects.toThrow()
    await expect(
      db
        .insert(schema.weeklyMenuDay)
        .values({ ...baseDay, context: 'vacation' }),
    ).rejects.toThrow()
    await expect(
      db
        .insert(schema.weeklyMenuDay)
        .values({ ...baseDay, scope: 'breakfast' }),
    ).rejects.toThrow()
    await expect(
      db
        .insert(schema.weeklyMenuDay)
        .values({ ...baseDay, userId: foreignOwnerId, day: 'Tuesday' }),
    ).rejects.toThrow()
    await expect(
      db
        .insert(schema.weeklyMenuDay)
        .values({ ...baseDay, lunchRecipeId: dinnerRecipeId }),
    ).rejects.toThrow()

    await db.insert(schema.weeklyMenuDay).values({
      ...baseDay,
      day: 'Tuesday',
      dinnerRecipeId,
    })
    await expect(
      db
        .update(schema.recipe)
        .set({ slots: ['lunch'] })
        .where(eq(schema.recipe.id, dinnerRecipeId)),
    ).rejects.toThrow()

    await db
      .update(schema.recipe)
      .set({ slots: ['lunch', 'dinner'] })
      .where(eq(schema.recipe.id, dinnerRecipeId))
    const both = emptyMenu('2030-01-07')
    both.days.Tuesday.lunchRecipeId = dinnerRecipeId
    both.days.Tuesday.dinnerRecipeId = dinnerRecipeId
    expect(
      (await saveMenuWeekForUser(constraintOwnerId, both)).menu.days.Tuesday,
    ).toMatchObject({
      lunchRecipeId: dinnerRecipeId,
      dinnerRecipeId: dinnerRecipeId,
    })
    await expect(
      db
        .update(schema.recipe)
        .set({ slots: ['dinner'] })
        .where(eq(schema.recipe.id, dinnerRecipeId)),
    ).rejects.toThrow()

    await db.delete(schema.recipe).where(eq(schema.recipe.id, dinnerRecipeId))
    const savedDay = (
      await loadMenuWeekForUser(constraintOwnerId, '2030-01-07')
    ).menu.days.Tuesday
    expect(savedDay).toMatchObject({
      lunchRecipeId: null,
      dinnerRecipeId: null,
    })

    await db.delete(schema.user).where(eq(schema.user.id, constraintOwnerId))
    await db.delete(schema.user).where(eq(schema.user.id, foreignOwnerId))
  })
})

async function insertUser(id: string) {
  await db.insert(schema.user).values({
    id,
    name: 'Menu tester',
    email: `${id}@example.com`,
    emailVerified: true,
  })
}
