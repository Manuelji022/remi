// Ways the lunch-and-dinner schedule could fail, written before the code:
// 1. A lunch or dinner choice does not survive the round trip through the model.
// 2. A day saved before per-meal choices reads back as the wrong meals.
// 3. Changing one day's meals touches another day or leaves a stale scope.
// 4. The week summary counts meals that are not cooked at home.
// 5. The summary lists meals out in a different order from the week.
import { describe, expect, it } from 'vitest'
import type { DAYS } from '#/features/weekly-menu/constants'
import {
  dayMealsFromSchedule,
  dayMealsOf,
  scheduleFromDayMeals,
  setDayMeals,
  summarizeWeekMeals,
} from '#/features/weekly-menu/schedule-domain'
import type { DayMeals } from '#/features/weekly-menu/schedule-domain'
import { getDefaultPreferences } from '#/features/weekly-menu/types'
import { applySchedule, emptyMenu } from '#/features/weekly-menu/week'

const everyCombination: DayMeals[] = [
  { lunch: 'home', dinner: 'home' },
  { lunch: 'home', dinner: 'out' },
  { lunch: 'office', dinner: 'home' },
  { lunch: 'office', dinner: 'out' },
  { lunch: 'out', dinner: 'home' },
  { lunch: 'out', dinner: 'out' },
]

describe('lunch and dinner schedule', () => {
  it('keeps every lunch and dinner choice through the model', () => {
    for (const meals of everyCombination) {
      const { context, scope } = scheduleFromDayMeals(meals)
      const saved = applySchedule(emptyMenu('2026-09-28'), {
        dayContexts: context ? { Monday: context } : {},
        planningScopes: { Monday: scope },
      })
      const day = saved.days.Monday

      expect(dayMealsFromSchedule(day.context, day.scope)).toEqual(meals)
    }
  })

  it('reads days saved before per-meal choices', () => {
    expect(dayMealsFromSchedule(null, 'lunch')).toEqual({
      lunch: 'home',
      dinner: 'out',
    })
    expect(dayMealsFromSchedule(null, 'dinner')).toEqual({
      lunch: 'out',
      dinner: 'home',
    })
    expect(dayMealsFromSchedule('office', 'dinner')).toEqual({
      lunch: 'office',
      dinner: 'home',
    })
  })

  it('changes only the chosen day', () => {
    const before = {
      dayContexts: { Monday: 'office' as const },
      planningScopes: { Monday: 'dinner' as const, Tuesday: 'lunch' as const },
    }

    const after = setDayMeals(before, 'Tuesday', {
      lunch: 'home',
      dinner: 'home',
    })

    expect(after).toEqual({
      dayContexts: { Monday: 'office' },
      planningScopes: { Monday: 'dinner' },
    })
    expect(dayMealsOf(after, 'Tuesday')).toEqual({
      lunch: 'home',
      dinner: 'home',
    })

    const out = setDayMeals(after, 'Monday', { lunch: 'out', dinner: 'out' })
    expect(out.dayContexts.Monday).toBe('eatOut')
    expect(out.planningScopes.Monday).toBe('none')
  })

  it('counts only the meals cooked at home, in week order', () => {
    let week = getDefaultPreferences()
    const choices: Partial<Record<(typeof DAYS)[number], DayMeals>> = {
      Saturday: { lunch: 'out', dinner: 'out' },
      Monday: { lunch: 'office', dinner: 'home' },
      Friday: { lunch: 'home', dinner: 'out' },
      Tuesday: { lunch: 'office', dinner: 'out' },
    }
    for (const [day, meals] of Object.entries(choices)) {
      week = setDayMeals(week, day as (typeof DAYS)[number], meals)
    }

    expect(summarizeWeekMeals(week)).toEqual({
      lunches: 4,
      dinners: 4,
      officeDays: ['Monday', 'Tuesday'],
      mealsOut: [
        { day: 'Tuesday', slot: 'dinner' },
        { day: 'Friday', slot: 'dinner' },
        { day: 'Saturday', slot: 'lunch' },
        { day: 'Saturday', slot: 'dinner' },
      ],
    })
  })
})
