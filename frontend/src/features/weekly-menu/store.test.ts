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
const {
  editMenuMealForHousehold,
  loadMenuWeekForHousehold,
  saveMenuWeekForHousehold,
} = await import('#/features/weekly-menu/store')

describe('menu week store', () => {
  const ownerId = crypto.randomUUID()
  const otherId = crypto.randomUUID()

  afterAll(async () => {
    await db
      .delete(schema.organization)
      .where(eq(schema.organization.id, ownerId))
    await db
      .delete(schema.organization)
      .where(eq(schema.organization.id, otherId))
  })

  it('saves the current week and the prior week for the owner only', async () => {
    await insertHousehold(ownerId)
    await insertHousehold(otherId)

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
      organizationId: ownerId,
      name: 'Lemon pasta',
      slots: ['dinner'],
    })
    current.days.Monday.dinnerRecipeId = pastaId

    const saved = await saveMenuWeekForHousehold(ownerId, current)
    await saveMenuWeekForHousehold(ownerId, current)
    await saveMenuWeekForHousehold(ownerId, prior)

    expect(saved.menu.days.Monday).toEqual({
      context: 'office',
      scope: 'dinner',
      lunchRecipeId: null,
      dinnerRecipeId: pastaId,
    })
    expect(saved.hasSavedMenu).toBe(true)
    expect(saved.recipeNames).toEqual({ [pastaId]: 'Lemon pasta' })

    const loadedCurrent = await loadMenuWeekForHousehold(ownerId, '2026-09-28')
    const loadedPrior = await loadMenuWeekForHousehold(ownerId, '2026-09-21')
    const otherCurrent = await loadMenuWeekForHousehold(otherId, '2026-09-28')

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
      .where(eq(schema.weeklyMenu.organizationId, ownerId))
    expect(ownerWeeks.map((week) => week.weekStart).sort()).toEqual([
      '2026-09-21',
      '2026-09-28',
    ])

    const stolen = applySchedule(emptyMenu('2026-09-28'), {
      dayContexts: { Monday: 'office' },
      planningScopes: { Monday: 'dinner' },
    })
    stolen.days.Monday.dinnerRecipeId = pastaId
    await expect(
      saveMenuWeekForHousehold(otherId, stolen),
    ).rejects.toBeInstanceOf(MenuInputError)
    expect(
      (await loadMenuWeekForHousehold(ownerId, '2026-09-28')).menu.days.Monday
        .dinnerRecipeId,
    ).toBe(pastaId)

    const soupId = crypto.randomUUID()
    await db.insert(schema.recipe).values({
      id: soupId,
      organizationId: ownerId,
      name: 'Tomato soup',
      slots: ['lunch'],
    })
    const mismatched = emptyMenu('2026-10-05')
    mismatched.days.Tuesday.dinnerRecipeId = soupId
    await expect(
      saveMenuWeekForHousehold(ownerId, mismatched),
    ).rejects.toBeInstanceOf(MenuInputError)

    const repeated = emptyMenu('2026-10-05')
    repeated.days.Monday = {
      context: 'office',
      scope: 'dinner',
      lunchRecipeId: null,
      dinnerRecipeId: pastaId,
    }
    repeated.days.Tuesday.dinnerRecipeId = pastaId
    const repeatedSaved = await saveMenuWeekForHousehold(ownerId, repeated)
    expect(repeatedSaved.menu.days.Monday.dinnerRecipeId).toBe(pastaId)
    expect(repeatedSaved.menu.days.Tuesday.dinnerRecipeId).toBe(pastaId)

    await db.delete(schema.recipe).where(eq(schema.recipe.id, pastaId))
    expect(
      (await loadMenuWeekForHousehold(ownerId, '2026-09-28')).menu.days.Monday
        .dinnerRecipeId,
    ).toBeNull()
  })

  // A stale swap must not save half a move, overwrite another edit, fill an
  // away meal, or place a recipe from a different catalog or meal slot.
  it('edits only the expected home meals of the saved household week', async () => {
    const home = crypto.randomUUID()
    const other = crypto.randomUUID()
    await insertHousehold(home)
    await insertHousehold(other)
    const [a, b, lunch, foreign] = Array.from({ length: 4 }, () =>
      crypto.randomUUID(),
    )
    await db.insert(schema.recipe).values([
      { id: a, organizationId: home, name: 'A', slots: ['dinner'] },
      { id: b, organizationId: home, name: 'B', slots: ['dinner'] },
      { id: lunch, organizationId: home, name: 'Lunch', slots: ['lunch'] },
      { id: foreign, organizationId: other, name: 'Other', slots: ['dinner'] },
    ])
    const menu = applySchedule(emptyMenu('2026-09-28'), {
      dayContexts: { Wednesday: 'eatOut' },
      planningScopes: { Wednesday: 'lunch' },
    })
    menu.days.Monday.dinnerRecipeId = a
    menu.days.Tuesday.dinnerRecipeId = b
    await saveMenuWeekForHousehold(home, menu)
    const edit = {
      weekStart: menu.weekStart,
      day: 'Monday',
      slot: 'dinner',
      previousId: a,
      recipeId: null,
    } as const
    for (const invalid of [
      { ...edit, swapDay: 'Tuesday' as const }, // destination is no longer empty
      { ...edit, swapDay: 'Wednesday' as const },
      { ...edit, previousId: b },
      { ...edit, recipeId: lunch },
      { ...edit, recipeId: foreign },
    ]) {
      await expect(
        editMenuMealForHousehold(home, invalid),
      ).rejects.toBeInstanceOf(MenuInputError)
    }
    expect((await loadMenuWeekForHousehold(home, menu.weekStart)).menu).toEqual(
      menu,
    )
    await editMenuMealForHousehold(home, {
      ...edit,
      slot: 'lunch',
      previousId: null,
      recipeId: lunch,
    })
    const saved = await editMenuMealForHousehold(home, {
      ...edit,
      swapDay: 'Tuesday',
      recipeId: b,
    })
    menu.days.Monday.lunchRecipeId = lunch
    menu.days.Monday.dinnerRecipeId = b
    menu.days.Tuesday.dinnerRecipeId = a
    expect(saved.menu).toEqual(menu)
  })

  it('enforces weekly-menu integrity constraints in the database', async () => {
    const constraintOwnerId = crypto.randomUUID()
    const foreignOwnerId = crypto.randomUUID()
    const weeklyMenuId = crypto.randomUUID()
    const dinnerRecipeId = crypto.randomUUID()

    await insertHousehold(constraintOwnerId)
    await insertHousehold(foreignOwnerId)
    await db.insert(schema.weeklyMenu).values({
      id: weeklyMenuId,
      organizationId: constraintOwnerId,
      weekStart: '2030-01-07',
    })

    for (const slots of [[], ['lunch', 'lunch'], ['breakfast']]) {
      await expect(
        db.insert(schema.recipe).values({
          id: crypto.randomUUID(),
          organizationId: constraintOwnerId,
          name: 'Invalid slots',
          slots,
        }),
      ).rejects.toThrow()
    }

    await db.insert(schema.recipe).values({
      id: dinnerRecipeId,
      organizationId: constraintOwnerId,
      name: 'Dinner recipe',
      slots: ['dinner'],
    })

    const baseDay = {
      id: crypto.randomUUID(),
      weeklyMenuId,
      organizationId: constraintOwnerId,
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
        .values({ ...baseDay, organizationId: foreignOwnerId, day: 'Tuesday' }),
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
      (await saveMenuWeekForHousehold(constraintOwnerId, both)).menu.days
        .Tuesday,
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
      await loadMenuWeekForHousehold(constraintOwnerId, '2030-01-07')
    ).menu.days.Tuesday
    expect(savedDay).toMatchObject({
      lunchRecipeId: null,
      dinnerRecipeId: null,
    })

    await db
      .delete(schema.organization)
      .where(eq(schema.organization.id, constraintOwnerId))
    await db
      .delete(schema.organization)
      .where(eq(schema.organization.id, foreignOwnerId))
  })
})

async function insertHousehold(id: string) {
  await db.insert(schema.organization).values({
    id,
    name: 'Menu tester',
    slug: id,
    createdAt: new Date(),
  })
}
