import { DAYS } from './constants'
import type { Day } from './constants'
import type { DayContext, PlanningScope, Preferences } from './types'

export type SchedulePreferences = Pick<
  Preferences,
  'dayContexts' | 'planningScopes'
>

export type ScheduleDayContextChange = (day: Day, context: DayContext) => void
export type SchedulePlanningScopeChange = (
  day: Day,
  scope: PlanningScope,
) => void

export function getBlockedPlanningScopes(
  dayContext: DayContext | null,
): ReadonlyArray<PlanningScope> {
  if (dayContext === 'office') return ['lunch', 'both']
  if (dayContext === 'eatOut') return ['both']
  return ['none']
}

export function getPlanningScopeForContext(
  dayContext: DayContext | null,
  currentScope: PlanningScope,
): PlanningScope {
  if (!getBlockedPlanningScopes(dayContext).includes(currentScope)) {
    return currentScope
  }
  return dayContext ? 'dinner' : 'both'
}

export function updateScheduleDayContext(
  preferences: SchedulePreferences,
  day: Day,
  context: DayContext,
): SchedulePreferences {
  const dayContexts = { ...preferences.dayContexts }
  const nextContext = preferences.dayContexts[day] === context ? null : context
  if (nextContext) dayContexts[day] = nextContext
  else delete dayContexts[day]
  return {
    ...preferences,
    dayContexts,
    planningScopes: {
      ...preferences.planningScopes,
      [day]: getPlanningScopeForContext(
        nextContext,
        preferences.planningScopes[day] ?? 'both',
      ),
    },
  }
}

export function updateSchedulePlanningScope(
  preferences: SchedulePreferences,
  day: Day,
  scope: PlanningScope,
): SchedulePreferences {
  if (
    (preferences.planningScopes[day] ?? 'both') === scope ||
    getBlockedPlanningScopes(preferences.dayContexts[day] ?? null).includes(
      scope,
    )
  )
    return preferences
  return {
    ...preferences,
    planningScopes: { ...preferences.planningScopes, [day]: scope },
  }
}

// Where each meal of a day is eaten. The model stores a day context and the
// meals cooked at home; this is the same day, read one meal at a time.
export type LunchPlace = 'home' | 'office' | 'out'
export type DinnerPlace = 'home' | 'out'
export type DayMeals = { lunch: LunchPlace; dinner: DinnerPlace }

export function dayMealsFromSchedule(
  context: DayContext | null,
  scope: PlanningScope,
): DayMeals {
  const cooks = (slot: 'lunch' | 'dinner') => scope === 'both' || scope === slot
  return {
    lunch: context === 'office' ? 'office' : cooks('lunch') ? 'home' : 'out',
    dinner: cooks('dinner') ? 'home' : 'out',
  }
}

export function scheduleFromDayMeals(meals: DayMeals): {
  context: DayContext | null
  scope: PlanningScope
} {
  const lunchHome = meals.lunch === 'home'
  const dinnerHome = meals.dinner === 'home'
  const scope: PlanningScope =
    lunchHome && dinnerHome
      ? 'both'
      : lunchHome
        ? 'lunch'
        : dinnerHome
          ? 'dinner'
          : 'none'
  if (meals.lunch === 'office') return { context: 'office', scope }
  return { context: scope === 'both' ? null : 'eatOut', scope }
}

export function dayMealsOf(preferences: SchedulePreferences, day: Day) {
  return dayMealsFromSchedule(
    preferences.dayContexts[day] ?? null,
    preferences.planningScopes[day] ?? 'both',
  )
}

export function setDayMeals(
  preferences: SchedulePreferences,
  day: Day,
  meals: DayMeals,
): SchedulePreferences {
  const { context, scope } = scheduleFromDayMeals(meals)
  const dayContexts = { ...preferences.dayContexts }
  const planningScopes = { ...preferences.planningScopes }
  if (context) dayContexts[day] = context
  else delete dayContexts[day]
  if (scope === 'both') delete planningScopes[day]
  else planningScopes[day] = scope
  return { ...preferences, dayContexts, planningScopes }
}

export type WeekMealsSummary = {
  lunches: number
  dinners: number
  officeDays: Day[]
  mealsOut: { day: Day; slot: 'lunch' | 'dinner' }[]
}

export function summarizeWeekMeals(
  preferences: SchedulePreferences,
): WeekMealsSummary {
  const summary: WeekMealsSummary = {
    lunches: 0,
    dinners: 0,
    officeDays: [],
    mealsOut: [],
  }
  for (const day of DAYS) {
    const meals = dayMealsOf(preferences, day)
    if (meals.lunch === 'home') summary.lunches++
    if (meals.lunch === 'office') summary.officeDays.push(day)
    if (meals.lunch === 'out') summary.mealsOut.push({ day, slot: 'lunch' })
    if (meals.dinner === 'home') summary.dinners++
    else summary.mealsOut.push({ day, slot: 'dinner' })
  }
  return summary
}
