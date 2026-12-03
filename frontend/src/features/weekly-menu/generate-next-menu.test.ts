import { beforeEach, afterEach, expect, it, vi } from 'vitest'
import {
  generateNextWeeklyMenuForUser,
  generateNextWeeklyMenuInputSchema,
} from './generate-next-menu'
import {
  AiGenerationInProgressError,
  AiGenerationLimitError,
} from './ai-generation-guard'
import { emptyMenu } from './week'
import { DAYS } from './constants'
import type { MenuPlanContext } from './menu-planner'

const mock = vi.hoisted(() => ({
  load: vi.fn(),
  guard: vi.fn(),
  stale: vi.fn(),
  plan: vi.fn(),
}))
vi.mock('./ai-generation-store', () => ({
  loadAiMenuContextForUser: mock.load,
  AiGenerationStaleWeekError: class extends Error {
    constructor(readonly expectedTargetWeekStart: string) {
      super('stale')
    }
  },
}))
vi.mock('./ai-generation-guard', () => ({
  runAiGenerationWithGuard: mock.guard,
  AiGenerationLimitError: class extends Error {},
  AiGenerationInProgressError: class extends Error {},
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
  mock.guard.mockImplementation(async (_, generate) => generate())
})
afterEach(() => {
  vi.unstubAllEnvs()
  vi.useRealTimers()
})
it('loads outside one guard, passes identity/week/default variant seed, and checks stale twice', async () => {
  mock.guard.mockImplementation(async (id, generate) => {
    expect(mock.load).toHaveBeenCalledExactlyOnceWith(
      'user',
      ctx.targetWeekStart,
      ctx.schedule,
    )
    expect(id).toBe('user')
    return generate()
  })
  expect(await generateNextWeeklyMenuForUser('user', input())).toMatchObject({
    ok: true,
  })
  expect(mock.guard).toHaveBeenCalledTimes(1)
  expect(mock.plan).toHaveBeenCalledExactlyOnceWith(ctx, 'user:2026-11-09:0')
  expect(mock.stale).toHaveBeenCalledTimes(2)
})
it('validates variant bounds and plumbs an explicit variant', async () => {
  for (const variant of [-1, 1000, 0.1, '1'])
    expect(
      generateNextWeeklyMenuInputSchema.safeParse({ ...input(), variant })
        .success,
    ).toBe(false)
  await generateNextWeeklyMenuForUser('user', { ...input(), variant: 999 })
  expect(mock.plan).toHaveBeenCalledWith(ctx, 'user:2026-11-09:999')
})
it('keeps pre/post stale checks and propagates database errors', async () => {
  mock.stale.mockReturnValueOnce('2026-11-16')
  expect(await generateNextWeeklyMenuForUser('u', input())).toMatchObject({
    ok: false,
    reason: 'stale-week',
    expectedTargetWeekStart: '2026-11-16',
  })
  expect(mock.load).not.toHaveBeenCalled()
  mock.stale.mockReturnValueOnce(null).mockReturnValueOnce('2026-11-16')
  expect(await generateNextWeeklyMenuForUser('u', input())).toMatchObject({
    reason: 'stale-week',
  })
  mock.load.mockRejectedValueOnce(new Error('database'))
  await expect(generateNextWeeklyMenuForUser('u', input())).rejects.toThrow(
    'database',
  )
})
it.each([
  [AiGenerationLimitError, 'rate-limited'],
  [AiGenerationInProgressError, 'in-progress'],
] as const)('routes guard %s', async (ErrorType, reason) => {
  mock.guard.mockRejectedValueOnce(new ErrorType())
  expect(await generateNextWeeklyMenuForUser('u', input())).toEqual({
    ok: false,
    reason,
  })
})
it('only attaches a matching-week proposal', async () => {
  await generateNextWeeklyMenuForUser('u', {
    ...input(),
    previousMenu: emptyMenu('2026-11-02'),
  })
  expect(ctx.previousProposal).toBeUndefined()
  const previous = emptyMenu(ctx.targetWeekStart)
  await generateNextWeeklyMenuForUser('u', {
    ...input(),
    previousMenu: previous,
  })
  expect(ctx.previousProposal).toEqual(previous)
})
it('runs the planner in mock mode and gates empty scenarios out of production', async () => {
  vi.stubEnv('AI_WEEKLY_MENU_MOCK', 'true')
  await generateNextWeeklyMenuForUser('u', input())
  expect(mock.plan).toHaveBeenCalledTimes(1)
  mock.plan.mockClear()
  await generateNextWeeklyMenuForUser('u', {
    ...input(),
    mockScenario: 'empty',
  })
  expect(mock.plan).not.toHaveBeenCalled()
  vi.stubEnv('NODE_ENV', 'production')
  await generateNextWeeklyMenuForUser('u', {
    ...input(),
    mockScenario: 'empty',
  })
  expect(mock.plan).toHaveBeenCalledTimes(1)
})
it.each(['rate-limited', 'in-progress', 'stale'] as const)(
  'short circuits development mock %s',
  async (mockScenario) => {
    vi.stubEnv('AI_WEEKLY_MENU_MOCK', 'true')
    expect(
      await generateNextWeeklyMenuForUser('u', { ...input(), mockScenario }),
    ).toMatchObject({ ok: false })
    expect(mock.load).not.toHaveBeenCalled()
  },
)
it('ignores a mock scenario without the flag and rejects removed mock scenarios', async () => {
  await generateNextWeeklyMenuForUser('u', {
    ...input(),
    mockScenario: 'empty',
  })
  expect(mock.plan).toHaveBeenCalledTimes(1)
  for (const mockScenario of ['ok', 'slow', 'decision-invalid'])
    expect(
      generateNextWeeklyMenuInputSchema.safeParse({ ...input(), mockScenario })
        .success,
    ).toBe(false)
})
it('retains the development error shortcut', async () => {
  vi.stubEnv('AI_WEEKLY_MENU_MOCK', 'true')
  vi.useFakeTimers()
  const result = expect(
    generateNextWeeklyMenuForUser('u', { ...input(), mockScenario: 'error' }),
  ).rejects.toThrow('generation failed')
  await vi.runAllTimersAsync()
  await result
  expect(mock.guard).not.toHaveBeenCalled()
})
