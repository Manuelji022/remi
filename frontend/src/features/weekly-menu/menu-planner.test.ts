import { expect, it } from 'vitest'
import { planWeeklyMenu } from './menu-planner'
import type { MenuPlanContext } from './menu-planner'
import { DAYS } from './constants'
import { emptyMenu } from './week'
import { menuForTargetSchedule } from './ai-schedule'
import type { Recipe } from '#/features/recipes/recipe'

const recipe = (
  id: string,
  slots: Recipe['slots'] = ['lunch', 'dinner'],
): Recipe => ({ id, name: id, slots, ingredients: [] })
const context = (recipes: Recipe[]): MenuPlanContext => ({
  targetWeekStart: '2026-11-09',
  schedule: Object.fromEntries(
    DAYS.map((day) => [day, { context: null, scope: 'both' }]),
  ) as MenuPlanContext['schedule'],
  recipes,
  history: [],
})
const ids = (menu: ReturnType<typeof emptyMenu>) =>
  DAYS.flatMap((day) => [
    menu.days[day].lunchRecipeId,
    menu.days[day].dinnerRecipeId,
  ]).filter((id) => id !== null)
const lunches = (ctx: MenuPlanContext) => {
  for (const day of DAYS) ctx.schedule[day].scope = 'lunch'
  return ctx
}

it('is byte deterministic, catalog-order independent and does not mutate inputs', () => {
  const ctx = context(Array.from({ length: 20 }, (_, i) => recipe(String(i))))
  const before = JSON.stringify(ctx)
  const first = JSON.stringify(planWeeklyMenu(ctx, 'seed'))
  expect(JSON.stringify(planWeeklyMenu(ctx, 'seed'))).toBe(first)
  expect(JSON.stringify(ctx)).toBe(before)
  expect(
    JSON.stringify(
      planWeeklyMenu(
        { ...ctx, recipes: ctx.recipes.slice().reverse() },
        'seed',
      ),
    ),
  ).toBe(first)
  expect(new Set(ids(JSON.parse(first).menu)).size).toBe(14)
})
it('honors normalized schedule, catalog membership, slot eligibility and deduplication', () => {
  const ctx = context([
    recipe('l', ['lunch']),
    recipe('d', ['dinner']),
    recipe('l', ['lunch']),
  ])
  ctx.schedule.Monday = { context: 'office', scope: 'both' }
  ctx.schedule.Tuesday = { context: 'eatOut', scope: 'lunch' }
  const result = planWeeklyMenu(ctx, 'seed')
  const template = menuForTargetSchedule(ctx.targetWeekStart, ctx.schedule)
  for (const day of DAYS) {
    expect(result.menu.days[day]).toMatchObject({
      context: template.days[day].context,
      scope: template.days[day].scope,
    })
    expect(result.menu.days[day].lunchRecipeId).toBe(
      template.days[day].scope === 'dinner' ? null : 'l',
    )
    expect(result.menu.days[day].dinnerRecipeId).toBe(
      template.days[day].scope === 'lunch' ? null : 'd',
    )
  }
})
it('reports only needed empty pools and repeats a singleton safely', () => {
  expect(planWeeklyMenu(context([]), 's').unavailableSlots).toEqual([
    'lunch',
    'dinner',
  ])
  expect(planWeeklyMenu(lunches(context([])), 's').unavailableSlots).toEqual([
    'lunch',
  ])
  expect(ids(planWeeklyMenu(context([recipe('a')]), 's').menu)).toEqual(
    Array(14).fill('a'),
  )
})
it('maximizes repeat spacing and separates same-day meals', () => {
  const result = ids(
    planWeeklyMenu(context([recipe('a'), recipe('b')]), 's').menu,
  )
  for (let i = 1; i < result.length; i++)
    expect(result[i]).not.toBe(result[i - 1])
})
it('does not starve a scarce dual-slot pool', () => {
  const ctx = context([
    recipe('dual'),
    ...Array.from({ length: 7 }, (_, i) => recipe(`l${i}`, ['lunch'])),
  ])
  const result = planWeeklyMenu(ctx, 's').menu
  for (const day of DAYS) {
    expect(result.days[day].dinnerRecipeId).toBe('dual')
    expect(result.days[day].lunchRecipeId).not.toBe('dual')
  }
})
it('uses history decay and occurrence counts below uniqueness', () => {
  const ctx = lunches(
    context(Array.from({ length: 8 }, (_, i) => recipe(String(i)))),
  )
  ctx.history = Array.from({ length: 4 }, () => emptyMenu('2026-11-02'))
  ctx.history[0].days.Monday.lunchRecipeId = '0'
  ctx.history[1].days.Monday.lunchRecipeId = '1'
  const result = ids(planWeeklyMenu(ctx, 's').menu)
  expect(result).not.toContain('0')
  expect(result).toContain('1')
  expect(new Set(result).size).toBe(7)
  ctx.history[1].days.Tuesday.lunchRecipeId = '1'
  ctx.history[1].days.Wednesday.lunchRecipeId = '1'
  expect(ids(planWeeklyMenu(ctx, 's').menu)).not.toContain('1')
})
it('relabels a whole rotation when that spares recently eaten recipes', () => {
  const ctx = context([
    recipe('r0', ['lunch']),
    recipe('r1', ['dinner']),
    recipe('r2', ['lunch']),
  ])
  ctx.history = [emptyMenu('2026-11-02')]
  ctx.history[0].days.Sunday.dinnerRecipeId = 'r0'
  for (let variant = 0; variant < 20; variant++) {
    const { menu } = planWeeklyMenu(ctx, `u:week:${variant}`)
    const eaten = DAYS.map((day) => menu.days[day].lunchRecipeId)
    expect(eaten.filter((id) => id === 'r0')).toHaveLength(3)
    expect(eaten.filter((id) => id === 'r2')).toHaveLength(4)
  }
})
it('spreads forced repeats evenly across the catalog', () => {
  const ctx = context([
    recipe('lunch0', ['lunch']),
    recipe('dinner0', ['dinner']),
    recipe('dinner1', ['dinner']),
    recipe('dual0'),
  ])
  for (const day of DAYS.slice(0, 5)) ctx.schedule[day].scope = 'dinner'
  for (let variant = 0; variant < 20; variant++) {
    const eaten = ids(planWeeklyMenu(ctx, `u:week:${variant}`).menu)
    const uses = ctx.recipes.map(
      ({ id }) => eaten.filter((other) => other === id).length,
    )
    // nine meals over four recipes
    expect(uses.sort()).toEqual([2, 2, 2, 3])
  }
})
it('changes tied choices with variants and avoids previous proposals slot by slot', () => {
  const ctx = context(Array.from({ length: 16 }, (_, i) => recipe(String(i))))
  const first = planWeeklyMenu(ctx, 'u:week:0').menu
  expect(
    new Set(
      Array.from({ length: 10 }, (_, i) =>
        JSON.stringify(planWeeklyMenu(ctx, `u:week:${i}`).menu),
      ),
    ).size,
  ).toBeGreaterThan(1)
  ctx.previousProposal = first
  const next = planWeeklyMenu(ctx, 'u:week:0').menu
  for (const day of DAYS) {
    expect(next.days[day].lunchRecipeId).not.toBe(first.days[day].lunchRecipeId)
    expect(next.days[day].dinnerRecipeId).not.toBe(
      first.days[day].dinnerRecipeId,
    )
  }
})
it('never returns an avoidable identical proposal, even when history prefers it; ignores unknown IDs', () => {
  const ctx = lunches(context([recipe('a'), recipe('b')]))
  ctx.history = [emptyMenu('2026-11-02')]
  ctx.history[0].days.Monday.lunchRecipeId = 'b'
  ctx.previousProposal = planWeeklyMenu(ctx, 's').menu
  expect(planWeeklyMenu(ctx, 's').menu).not.toEqual(ctx.previousProposal)
  ctx.history[0].days.Tuesday.lunchRecipeId = 'deleted'
  expect(ids(planWeeklyMenu(ctx, 's').menu)).not.toContain('deleted')
})
