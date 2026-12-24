import '@tanstack/react-start/server-only'

import { and, eq, inArray, isNull } from 'drizzle-orm'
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
  MealEdit,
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
): Promise<LoadedMenuWeek> {
  const menu = parseCalendarWeek(input)
  await assertPlacedRecipes(db, householdId, placements(menu))

  await db.transaction(async (tx) => {
    const saved = await tx
      .insert(weeklyMenu)
      .values({
        id: crypto.randomUUID(),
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

    await tx
      .delete(weeklyMenuDay)
      .where(
        and(
          eq(weeklyMenuDay.weeklyMenuId, weeklyMenuId),
          eq(weeklyMenuDay.organizationId, householdId),
        ),
      )

    await tx
      .insert(weeklyMenuDay)
      .values(
        DAYS.map((day) =>
          dayRow(weeklyMenuId, householdId, day, menu.days[day]),
        ),
      )
  })

  return loadMenuWeekForHousehold(householdId, menu.weekStart)
}

export async function editMenuMealForHousehold(
  householdId: string,
  { weekStart, day, slot, previousId, recipeId, swapDay }: MealEdit,
): Promise<LoadedMenuWeek> {
  const field = slot === 'lunch' ? 'lunchRecipeId' : 'dinnerRecipeId'
  if (day === swapDay) throw new MenuInputError('Choose another day')

  await db.transaction(async (tx) => {
    const weeks = await tx
      .update(weeklyMenu)
      .set({ updatedAt: new Date() })
      .where(
        and(
          eq(weeklyMenu.organizationId, householdId),
          eq(weeklyMenu.weekStart, weekStart),
        ),
      )
      .returning({ id: weeklyMenu.id })
    const week = weeks.at(0)
    if (!week) throw new MenuInputError('Week not found')

    const changes = [{ day, before: previousId, after: recipeId }]
    if (swapDay)
      changes.push({ day: swapDay, before: recipeId, after: previousId })
    await assertPlacedRecipes(
      tx,
      householdId,
      changes.flatMap(({ after }) => (after ? [{ id: after, slot }] : [])),
    )

    // Only touch the chosen slots. A stale selection on either end rolls back
    // the entire swap, without undoing other household members' changes.
    for (const change of changes) {
      const updated = await tx
        .update(weeklyMenuDay)
        .set({ [field]: change.after })
        .where(
          and(
            eq(weeklyMenuDay.weeklyMenuId, week.id),
            eq(weeklyMenuDay.organizationId, householdId),
            eq(weeklyMenuDay.day, change.day),
            inArray(weeklyMenuDay.scope, ['both', slot]),
            change.before === null
              ? isNull(weeklyMenuDay[field])
              : eq(weeklyMenuDay[field], change.before),
          ),
        )
        .returning({ id: weeklyMenuDay.id })
      if (!updated.length) throw new MenuInputError('Meal changed')
    }
  })
  return loadMenuWeekForHousehold(householdId, weekStart)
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
  connection: Pick<typeof db, 'select'>,
  householdId: string,
  placed: ReturnType<typeof placements>,
): Promise<void> {
  const ids = [...new Set(placed.map((placement) => placement.id))]

  if (ids.length === 0) return

  const rows = await connection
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
