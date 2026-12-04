// Ways a day with nothing to cook could fail, written before the code:
// 1. Lunch at the office with dinner out cannot be stored.
// 2. Both meals out cannot be stored.
// 3. A day with nothing to cook still gets recipes, or keeps old ones.
// 4. A stored day with nothing to cook but a recipe id is accepted.
// 5. A dinner out on an office day is shown as covered by the office.
// 6. A day with no context and nothing to cook is accepted as ambiguous.
import { describe, expect, it } from 'vitest'
import {
  MenuInputError,
  applySchedule,
  assignRecipesToWeek,
  emptyMenu,
  parseCalendarWeek,
  scheduleFromMenu,
  showMenuDay,
} from '#/features/weekly-menu/week'

describe('days with nothing to cook', () => {
  it('stores lunch at the office with dinner out', () => {
    const saved = applySchedule(emptyMenu('2026-09-28'), {
      dayContexts: { Monday: 'office' },
      planningScopes: { Monday: 'none' },
    })

    expect(saved.days.Monday).toEqual({
      context: 'office',
      scope: 'none',
      lunchRecipeId: null,
      dinnerRecipeId: null,
    })
    expect(parseCalendarWeek(saved).days.Monday.scope).toBe('none')
  })

  it('stores both meals out', () => {
    const saved = applySchedule(emptyMenu('2026-09-28'), {
      dayContexts: { Friday: 'eatOut' },
      planningScopes: { Friday: 'none' },
    })

    expect(saved.days.Friday.context).toBe('eatOut')
    expect(saved.days.Friday.scope).toBe('none')
    expect(scheduleFromMenu(saved)).toEqual({
      dayContexts: { Friday: 'eatOut' },
      planningScopes: { Friday: 'none' },
    })
  })

  it('gives no recipes to a day with nothing to cook', () => {
    const menu = emptyMenu('2026-09-28')
    menu.days.Monday.lunchRecipeId = 'recipe-soup'
    menu.days.Monday.dinnerRecipeId = 'recipe-pasta'
    const saved = applySchedule(menu, {
      dayContexts: { Monday: 'eatOut' },
      planningScopes: { Monday: 'none' },
    })

    expect(saved.days.Monday.lunchRecipeId).toBeNull()
    expect(saved.days.Monday.dinnerRecipeId).toBeNull()

    const assigned = assignRecipesToWeek(saved, [
      { id: 'recipe-a', slots: ['lunch', 'dinner'] },
      { id: 'recipe-b', slots: ['lunch', 'dinner'] },
    ])
    expect(assigned.days.Monday.lunchRecipeId).toBeNull()
    expect(assigned.days.Monday.dinnerRecipeId).toBeNull()
    expect(assigned.days.Tuesday.lunchRecipeId).toBe('recipe-a')
  })

  it('rejects a stored day with nothing to cook and a recipe', () => {
    const menu = emptyMenu('2026-09-28')
    menu.days.Monday = {
      context: 'office',
      scope: 'none',
      lunchRecipeId: null,
      dinnerRecipeId: 'recipe-pasta',
    }

    expect(() => parseCalendarWeek(menu)).toThrow(MenuInputError)
  })

  it('rejects a day with no context and nothing to cook', () => {
    const menu = emptyMenu('2026-09-28')
    menu.days.Monday = {
      context: null,
      scope: 'none',
      lunchRecipeId: null,
      dinnerRecipeId: null,
    }

    expect(() => parseCalendarWeek(menu)).toThrow(MenuInputError)
  })

  it('shows a dinner out on an office day as eating out', () => {
    const shown = showMenuDay(
      {
        context: 'office',
        scope: 'none',
        lunchRecipeId: null,
        dinnerRecipeId: null,
      },
      {},
    )

    expect(shown.lunch).toEqual({ kind: 'covered', context: 'office' })
    expect(shown.dinner).toEqual({ kind: 'covered', context: 'eatOut' })
  })
})
