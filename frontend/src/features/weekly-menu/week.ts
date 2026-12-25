import { DAYS } from '#/features/weekly-menu/constants'
import type { Day } from '#/features/weekly-menu/constants'
import {
  dayContextSchema,
  planningScopeSchema,
} from '#/features/weekly-menu/types'
import type {
  DayContext,
  PlanningScope,
  Preferences,
} from '#/features/weekly-menu/types'
import { mealSlotSchema } from '#/features/recipes/recipe'
import type { MealSlot } from '#/features/recipes/recipe'
import { z } from 'zod'

export const weekStartSchema = z
  .string()
  .refine(isMonday, 'Week start must be a Monday')
export const dayPlanSchema = z.object({
  context: dayContextSchema.nullable(),
  scope: planningScopeSchema,
  lunchRecipeId: z
    .string()
    .refine((value) => value.trim() !== '' && value === value.trim())
    .nullable(),
  dinnerRecipeId: z
    .string()
    .refine((value) => value.trim() !== '' && value === value.trim())
    .nullable(),
})

export type DayPlan = z.infer<typeof dayPlanSchema>

// A swap uses the destination's current recipe (possibly null) as the new
// recipe here. Both values are checked against the saved week before writing.
export const mealEditSchema = z.object({
  weekStart: weekStartSchema,
  day: z.enum(DAYS),
  slot: mealSlotSchema,
  previousId: z.string().min(1).nullable(),
  recipeId: z.string().min(1).nullable(),
  swapDay: z.enum(DAYS).optional(),
})
export type MealEdit = z.infer<typeof mealEditSchema>

export const calendarWeekSchema = z.object({
  weekStart: weekStartSchema,
  days: z.record(z.enum(DAYS), dayPlanSchema),
})
export type CalendarWeekMenu = z.infer<typeof calendarWeekSchema>

export type LoadedMenuWeek = {
  menu: CalendarWeekMenu
  recipeNames: Record<string, string>
  hasSavedMenu: boolean
}

export type ShownMeal =
  | { kind: 'recipe'; name: string }
  | { kind: 'unplanned' }
  | { kind: 'covered'; context: DayContext }
  | { kind: 'outside' }

export class MenuInputError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'MenuInputError'
  }
}

export function weekStartFromDate(date: Date): string {
  const local = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const day = local.getDay()
  const delta = day === 0 ? -6 : 1 - day
  local.setDate(local.getDate() + delta)
  return formatIsoDate(
    local.getFullYear(),
    local.getMonth() + 1,
    local.getDate(),
  )
}

export function viewWeekStart(today: Date, offset: number): string {
  const clamped: -1 | 0 | 1 = offset <= -1 ? -1 : offset >= 1 ? 1 : 0
  return shiftWeekStart(weekStartFromDate(today), clamped)
}

export function shiftWeekStart(weekStart: string, offset: -1 | 0 | 1): string {
  const monday = parseWeekStart(weekStart)
  const [year, month, day] = monday.split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1, day))
  date.setUTCDate(date.getUTCDate() + offset * 7)
  return formatIsoDate(
    date.getUTCFullYear(),
    date.getUTCMonth() + 1,
    date.getUTCDate(),
  )
}

export type DayTiming = 'past' | 'today' | 'upcoming'

// Where a day of the viewed week sits against today, by local calendar date.
export function dayTiming(
  weekStart: string,
  dayIndex: number,
  today: Date,
): DayTiming {
  const [year, month, day] = parseWeekStart(weekStart).split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1, day + dayIndex))
  const iso = formatIsoDate(
    date.getUTCFullYear(),
    date.getUTCMonth() + 1,
    date.getUTCDate(),
  )
  const todayIso = formatIsoDate(
    today.getFullYear(),
    today.getMonth() + 1,
    today.getDate(),
  )
  if (iso < todayIso) return 'past'
  return iso === todayIso ? 'today' : 'upcoming'
}

export function emptyMenu(weekStart: string): CalendarWeekMenu {
  const monday = parseWeekStart(weekStart)
  const days = {} as Record<Day, DayPlan>

  for (const day of DAYS) {
    days[day] = emptyDay()
  }

  return { weekStart: monday, days }
}

export function applySchedule(
  menu: CalendarWeekMenu,
  preferences: Preferences,
): CalendarWeekMenu {
  const days = {} as Record<Day, DayPlan>

  for (const day of DAYS) {
    days[day] = planDay(
      menu.days[day],
      preferences.dayContexts[day] ?? null,
      preferences.planningScopes[day] ?? 'both',
    )
  }

  return { weekStart: menu.weekStart, days }
}

// Slot types that still need a home-planned recipe somewhere in the week,
// using the same covered-slot rules as scheduling and AI validation.
export function homePlannedSlotTypes(
  menu: CalendarWeekMenu,
): readonly MealSlot[] {
  return (['lunch', 'dinner'] as const).filter((slot) =>
    DAYS.some((day) => scopeIncludes(menu.days[day].scope, slot)),
  )
}

export function scheduleFromMenu(menu: {
  days: Record<Day, Pick<DayPlan, 'context' | 'scope'>>
}): Preferences {
  const dayContexts: Preferences['dayContexts'] = {}
  const planningScopes: Preferences['planningScopes'] = {}

  for (const day of DAYS) {
    const plan = menu.days[day]
    if (plan.context) dayContexts[day] = plan.context
    if (plan.scope !== 'both') planningScopes[day] = plan.scope
  }

  return { dayContexts, planningScopes }
}

export function showMenuDay(
  plan: DayPlan,
  recipeNames: Readonly<Record<string, string>>,
): {
  context: DayContext | null
  lunch: ShownMeal
  dinner: ShownMeal
} {
  return {
    context: plan.context,
    lunch: showSlot('lunch', plan, recipeNames),
    dinner: showSlot('dinner', plan, recipeNames),
  }
}

export function parseWeekStart(value: unknown): string {
  const parsed = weekStartSchema.safeParse(value)
  if (!parsed.success) throw new MenuInputError('Week start must be a Monday')
  return parsed.data
}

export function parseCalendarWeek(value: unknown): CalendarWeekMenu {
  const parsedWeek = calendarWeekSchema.safeParse(value)
  if (!parsedWeek.success) throw new MenuInputError('Invalid calendar week')

  const days = {} as Record<Day, DayPlan>
  for (const day of DAYS) days[day] = parseDay(parsedWeek.data.days[day])
  return { weekStart: parsedWeek.data.weekStart, days }
}

function planDay(
  current: DayPlan,
  context: DayContext | null,
  scope: PlanningScope,
): DayPlan {
  const planned = plannedScope(context, scope)
  return {
    context,
    scope: planned,
    lunchRecipeId: scopeIncludes(planned, 'lunch')
      ? current.lunchRecipeId
      : null,
    dinnerRecipeId: scopeIncludes(planned, 'dinner')
      ? current.dinnerRecipeId
      : null,
  }
}

function plannedScope(
  context: DayContext | null,
  scope: PlanningScope,
): PlanningScope {
  // The office covers lunch, and eating out leaves one meal at most.
  if (context === 'office') return scope === 'none' ? 'none' : 'dinner'
  if (context === 'eatOut') return scope === 'both' ? 'dinner' : scope
  // Nothing to cook needs a reason: with no context the day stays open.
  return scope === 'none' ? 'both' : scope
}

function showSlot(
  slot: MealSlot,
  plan: DayPlan,
  recipeNames: Readonly<Record<string, string>>,
): ShownMeal {
  if (!scopeIncludes(plan.scope, slot)) {
    if (!plan.context) return { kind: 'outside' }
    // The office only covers lunch; an uncooked dinner that day is eaten out.
    const context = slot === 'dinner' ? 'eatOut' : plan.context
    return { kind: 'covered', context }
  }

  const recipeId = slot === 'lunch' ? plan.lunchRecipeId : plan.dinnerRecipeId
  const name = recipeId ? recipeNames[recipeId] : undefined
  if (name) return { kind: 'recipe', name }

  return { kind: 'unplanned' }
}

export function scopeIncludes(scope: PlanningScope, slot: MealSlot): boolean {
  return scope === 'both' || scope === slot
}

export function parseDay(value: unknown): DayPlan {
  const parsed = dayPlanSchema.safeParse(value)
  if (!parsed.success) throw new MenuInputError('Day plan is required')

  const { context, scope, lunchRecipeId, dinnerRecipeId } = parsed.data
  const plan = planDay(
    { context: null, scope: 'both', lunchRecipeId, dinnerRecipeId },
    context,
    scope,
  )

  if (
    plan.context !== context ||
    plan.scope !== scope ||
    plan.lunchRecipeId !== lunchRecipeId ||
    plan.dinnerRecipeId !== dinnerRecipeId
  ) {
    throw new MenuInputError('Day plan does not match its context')
  }

  return plan
}

function emptyDay(): DayPlan {
  return {
    context: null,
    scope: 'both',
    lunchRecipeId: null,
    dinnerRecipeId: null,
  }
}

function isMonday(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) return false

  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const date = new Date(Date.UTC(year, month - 1, day))

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day &&
    date.getUTCDay() === 1
  )
}

function formatIsoDate(year: number, month: number, day: number): string {
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}
