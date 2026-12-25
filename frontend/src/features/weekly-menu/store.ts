import '@tanstack/react-start/server-only'

import { and, eq, inArray } from 'drizzle-orm'
import { DAYS } from '#/features/weekly-menu/constants'
import type { Day } from '#/features/weekly-menu/constants'
import { db, schema } from '#/shared/db'
import {
  MenuInputError,
  emptyMenu,
  parseCalendarWeek,
  parseWeekStart,
  readStoredDay,
} from '#/features/weekly-menu/week'
import type {
  CalendarWeekMenu,
  DayPlan,
  LoadedMenuWeek,
} from '#/features/weekly-menu/week'

const { recipe, weeklyMenu, weeklyMenuDay } = schema

export async function loadMenuWeekForHousehold(
  householdId: string,
  weekStart: string,
): Promise<LoadedMenuWeek> {
  const monday = parseWeekStart(weekStart)
  const loaded = await readMenu(householdId, monday)
  return {
    menu: loaded.menu,
    recipeNames: await recipeNamesFor(householdId, loaded.menu),
    hasSavedMenu: loaded.hasSavedMenu,
  }
}

export async function saveMenuWeekForHousehold(
  householdId: string,
  input: CalendarWeekMenu,
  checkForUpdate = false,
): Promise<LoadedMenuWeek & { changedExistingMenu: boolean }> {
  const menu = parseCalendarWeek(input)
  await assertPlacedRecipes(householdId, menu)

  const changedExistingMenu = await db.transaction(async (tx) => {
    const candidateId = crypto.randomUUID()
    const saved = await tx
      .insert(weeklyMenu)
      .values({
        id: candidateId,
        organizationId: householdId,
        weekStart: menu.weekStart,
      })
      .onConflictDoUpdate({
        target: [weeklyMenu.organizationId, weeklyMenu.weekStart],
        set: { updatedAt: new Date() },
      })
      .returning({ id: weeklyMenu.id })

    const weeklyMenuId = saved[0]?.id
    if (!weeklyMenuId) throw new Error('Week did not save')

    const weekDays = and(
      eq(weeklyMenuDay.weeklyMenuId, weeklyMenuId),
      eq(weeklyMenuDay.organizationId, householdId),
    )
    const deleteDays = tx.delete(weeklyMenuDay).where(weekDays)
    const previous =
      checkForUpdate && weeklyMenuId !== candidateId
        ? await deleteDays.returning({
            day: weeklyMenuDay.day,
            context: weeklyMenuDay.context,
            scope: weeklyMenuDay.scope,
            lunchRecipeId: weeklyMenuDay.lunchRecipeId,
            dinnerRecipeId: weeklyMenuDay.dinnerRecipeId,
          })
        : (await deleteDays, null)

    await tx
      .insert(weeklyMenuDay)
      .values(
        DAYS.map((day) =>
          dayRow(weeklyMenuId, householdId, day, menu.days[day]),
        ),
      )

    return Boolean(
      previous &&
      (previous.length !== DAYS.length ||
        previous.some((row) => {
          const day = DAYS.find((entry) => entry === row.day)
          if (!day) return true
          const after = menu.days[day]
          return (
            row.context !== after.context ||
            row.scope !== after.scope ||
            row.lunchRecipeId !== after.lunchRecipeId ||
            row.dinnerRecipeId !== after.dinnerRecipeId
          )
        })),
    )
  })

  return {
    ...(await loadMenuWeekForHousehold(householdId, menu.weekStart)),
    changedExistingMenu,
  }
}

async function readMenu(
  householdId: string,
  weekStart: string,
): Promise<{ menu: CalendarWeekMenu; hasSavedMenu: boolean }> {
  const row = await db.query.weeklyMenu.findFirst({
    where: and(
      eq(weeklyMenu.organizationId, householdId),
      eq(weeklyMenu.weekStart, weekStart),
    ),
    with: { days: true },
  })

  if (!row) return { menu: emptyMenu(weekStart), hasSavedMenu: false }

  const days = {} as CalendarWeekMenu['days']
  const storedDays = new Map(row.days.map((stored) => [stored.day, stored]))

  for (const day of DAYS) {
    const stored = storedDays.get(day)
    if (!stored) throw new Error('Invalid menu day')
    days[day] = storedDay(stored)
  }

  return { menu: { weekStart, days }, hasSavedMenu: true }
}

async function recipeNamesFor(
  householdId: string,
  menu: CalendarWeekMenu,
): Promise<Record<string, string>> {
  const ids = recipeIds(menu)
  if (ids.length === 0) return {}

  const rows = await db
    .select({ id: recipe.id, name: recipe.name })
    .from(recipe)
    .where(and(eq(recipe.organizationId, householdId), inArray(recipe.id, ids)))

  return Object.fromEntries(rows.map((row) => [row.id, row.name]))
}

async function assertPlacedRecipes(
  householdId: string,
  menu: CalendarWeekMenu,
): Promise<void> {
  const placed = placements(menu)
  const ids = [...new Set(placed.map((placement) => placement.id))]

  if (ids.length === 0) return

  const rows = await db
    .select({ id: recipe.id, slots: recipe.slots })
    .from(recipe)
    .where(and(eq(recipe.organizationId, householdId), inArray(recipe.id, ids)))

  const slots = new Map(rows.map((row) => [row.id, row.slots]))

  for (const placement of placed) {
    const recipeSlots = slots.get(placement.id)
    if (!recipeSlots) throw new MenuInputError('Recipe not found')
    if (!recipeSlots.includes(placement.slot)) {
      throw new MenuInputError('Recipe slot does not match the meal')
    }
  }
}

function placements(
  menu: CalendarWeekMenu,
): { id: string; slot: 'lunch' | 'dinner' }[] {
  const placed: { id: string; slot: 'lunch' | 'dinner' }[] = []

  for (const day of DAYS) {
    const plan = menu.days[day]
    if (plan.lunchRecipeId) {
      placed.push({ id: plan.lunchRecipeId, slot: 'lunch' })
    }
    if (plan.dinnerRecipeId) {
      placed.push({ id: plan.dinnerRecipeId, slot: 'dinner' })
    }
  }

  return placed
}

function recipeIds(menu: CalendarWeekMenu): string[] {
  const ids = new Set<string>()

  for (const day of DAYS) {
    const plan = menu.days[day]
    if (plan.lunchRecipeId) ids.add(plan.lunchRecipeId)
    if (plan.dinnerRecipeId) ids.add(plan.dinnerRecipeId)
  }

  return [...ids]
}

function dayRow(
  weeklyMenuId: string,
  householdId: string,
  day: Day,
  plan: DayPlan,
) {
  return {
    id: crypto.randomUUID(),
    weeklyMenuId,
    organizationId: householdId,
    day,
    context: plan.context,
    scope: plan.scope,
    lunchRecipeId: plan.lunchRecipeId,
    dinnerRecipeId: plan.dinnerRecipeId,
  }
}

function storedDay(row: {
  context: string | null
  scope: string
  lunchRecipeId: string | null
  dinnerRecipeId: string | null
}): DayPlan {
  return readStoredDay(row)
}
