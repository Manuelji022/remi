import { beforeEach, afterEach, expect, it, vi } from 'vitest'
import {
  generateNextWeeklyMenuForHousehold,
  generateNextWeeklyMenuInputSchema,
} from './generate-next-menu'
import { emptyMenu } from './week'
import { DAYS } from './constants'
import type { MenuPlanContext } from './menu-planner'

const mock = vi.hoisted(() => ({
  load: vi.fn(),
  stale: vi.fn(),
  plan: vi.fn(),
}))
vi.mock('./ai-generation-store', () => ({
  loadAiMenuContextForHousehold: mock.load,
  AiGenerationStaleWeekError: class extends Error {
    constructor(readonly expectedTargetWeekStart: string) {
      super('stale')
    }
  },
}))
vi.mock('./menu-planner', () => ({ planWeeklyMenu: mock.plan }))
vi.mock('./ai-schedule', async (original) => ({
  ...(await original<object>()),
  getStaleTargetWeekStart: mock.stale,
}))
let ctx: MenuPlanContext
const input = () => ({
  targetWeekStart: ctx.targetWeekStart,
  timeZone: 'UTC',
  schedule: ctx.schedule,
})
beforeEach(() => {
  vi.resetAllMocks()
  vi.stubEnv('AI_WEEKLY_MENU_MOCK', 'false')
  ctx = {
    targetWeekStart: '2026-11-09',
    schedule: Object.fromEntries(
      DAYS.map((day) => [day, { context: null, scope: 'both' }]),
    ) as MenuPlanContext['schedule'],
    recipes: [],
    history: [],
  }
  mock.load.mockResolvedValue(ctx)
  mock.plan.mockReturnValue({
    menu: emptyMenu(ctx.targetWeekStart),
    recipeNames: {},
    unavailableSlots: [],
  })
})
afterEach(() => {
  vi.unstubAllEnvs()
  vi.useRealTimers()
})
it('loads context, passes identity/week/default variant seed, and checks stale twice', async () => {
  expect(
    await generateNextWeeklyMenuForHousehold('user', input()),
  ).toMatchObject({
    ok: true,
  })
  expect(mock.load).toHaveBeenCalledExactlyOnceWith(
    'user',
    ctx.targetWeekStart,
    ctx.schedule,
  )
  expect(mock.plan).toHaveBeenCalledExactlyOnceWith(ctx, 'user:2026-11-09:0')
  expect(mock.stale).toHaveBeenCalledTimes(2)
})
it('validates variant bounds and plumbs an explicit variant', async () => {
  for (const variant of [-1, 1000, 0.1, '1'])
    expect(
      generateNextWeeklyMenuInputSchema.safeParse({ ...input(), variant })
        .success,
    ).toBe(false)
  await generateNextWeeklyMenuForHousehold('user', { ...input(), variant: 999 })
  expect(mock.plan).toHaveBeenCalledWith(ctx, 'user:2026-11-09:999')
})
it('keeps pre/post stale checks and propagates database errors', async () => {
  mock.stale.mockReturnValueOnce('2026-11-16')
  expect(await generateNextWeeklyMenuForHousehold('u', input())).toMatchObject({
    ok: false,
    reason: 'stale-week',
    expectedTargetWeekStart: '2026-11-16',
  })
  expect(mock.load).not.toHaveBeenCalled()
  mock.stale.mockReturnValueOnce(null).mockReturnValueOnce('2026-11-16')
  expect(await generateNextWeeklyMenuForHousehold('u', input())).toMatchObject({
    reason: 'stale-week',
  })
  mock.load.mockRejectedValueOnce(new Error('database'))
  await expect(
    generateNextWeeklyMenuForHousehold('u', input()),
  ).rejects.toThrow('database')
})
it('only attaches a matching-week proposal', async () => {
  await generateNextWeeklyMenuForHousehold('u', {
    ...input(),
    previousMenu: emptyMenu('2026-11-02'),
  })
  expect(ctx.previousProposal).toBeUndefined()
  const previous = emptyMenu(ctx.targetWeekStart)
  await generateNextWeeklyMenuForHousehold('u', {
    ...input(),
    previousMenu: previous,
  })
  expect(ctx.previousProposal).toEqual(previous)
})
it('runs the planner in mock mode and gates empty scenarios out of production', async () => {
  vi.stubEnv('AI_WEEKLY_MENU_MOCK', 'true')
  await generateNextWeeklyMenuForHousehold('u', input())
  expect(mock.plan).toHaveBeenCalledTimes(1)
  mock.plan.mockClear()
  await generateNextWeeklyMenuForHousehold('u', {
    ...input(),
    mockScenario: 'empty',
  })
  expect(mock.plan).not.toHaveBeenCalled()
  vi.stubEnv('NODE_ENV', 'production')
  await generateNextWeeklyMenuForHousehold('u', {
    ...input(),
    mockScenario: 'empty',
  })
  expect(mock.plan).toHaveBeenCalledTimes(1)
})
it('short circuits the development stale mock', async () => {
  vi.stubEnv('AI_WEEKLY_MENU_MOCK', 'true')
  expect(
    await generateNextWeeklyMenuForHousehold('u', {
      ...input(),
      mockScenario: 'stale',
    }),
  ).toMatchObject({ ok: false, reason: 'stale-week' })
  expect(mock.load).not.toHaveBeenCalled()
})
it('ignores a mock scenario without the flag and rejects removed mock scenarios', async () => {
  await generateNextWeeklyMenuForHousehold('u', {
    ...input(),
    mockScenario: 'empty',
  })
  expect(mock.plan).toHaveBeenCalledTimes(1)
  for (const mockScenario of [
    'ok',
    'slow',
    'decision-invalid',
    'rate-limited',
    'in-progress',
  ])
    expect(
      generateNextWeeklyMenuInputSchema.safeParse({ ...input(), mockScenario })
        .success,
    ).toBe(false)
})
it('retains the development error shortcut', async () => {
  vi.stubEnv('AI_WEEKLY_MENU_MOCK', 'true')
  vi.useFakeTimers()
  const result = expect(
    generateNextWeeklyMenuForHousehold('u', {
      ...input(),
      mockScenario: 'error',
    }),
  ).rejects.toThrow('generation failed')
  await vi.runAllTimersAsync()
  await result
  expect(mock.load).not.toHaveBeenCalled()
})
