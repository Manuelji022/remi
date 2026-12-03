import '@tanstack/react-start/server-only'

import { z } from 'zod'
import {
  AiGenerationInProgressError,
  AiGenerationLimitError,
  runAiGenerationWithGuard,
} from '#/features/weekly-menu/ai-generation-guard'
import {
  aiMockScenarioSchema,
  isAiMockEnabled,
  mockEmptyMenu,
} from '#/features/weekly-menu/ai-mock'
import { planWeeklyMenu } from './menu-planner'
import {
  AiGenerationStaleWeekError,
  loadAiMenuContextForUser,
} from '#/features/weekly-menu/ai-generation-store'
import {
  calendarTimeZoneSchema,
  getStaleTargetWeekStart,
  nextCalendarWeekStart,
  targetWeekScheduleSchema,
} from '#/features/weekly-menu/ai-schedule'
import {
  calendarWeekSchema,
  weekStartSchema,
} from '#/features/weekly-menu/week'

export const generateNextWeeklyMenuInputSchema = z.object({
  targetWeekStart: weekStartSchema,
  timeZone: calendarTimeZoneSchema,
  schedule: targetWeekScheduleSchema,
  mockScenario: aiMockScenarioSchema.optional(),
  previousMenu: calendarWeekSchema.optional(),
  variant: z.number().int().min(0).max(999).optional(),
})

export type GenerateNextWeeklyMenuInput = z.infer<
  typeof generateNextWeeklyMenuInputSchema
>

type MockScenario = GenerateNextWeeklyMenuInput['mockScenario']

async function mockShortCircuit(scenario: MockScenario, timeZone: string) {
  if (scenario === 'error') {
    await new Promise((resolve) => setTimeout(resolve, 1_000))
    throw new Error('AI Weekly Menu generation failed')
  }
  if (scenario === 'rate-limited') {
    return { ok: false as const, reason: 'rate-limited' as const }
  }
  if (scenario === 'in-progress') {
    return { ok: false as const, reason: 'in-progress' as const }
  }
  if (scenario === 'stale') {
    return {
      ok: false as const,
      reason: 'stale-week' as const,
      expectedTargetWeekStart: nextCalendarWeekStart(new Date(), timeZone),
    }
  }
  return undefined
}

function assertCurrentTarget(targetWeekStart: string, timeZone: string) {
  const expectedTargetWeekStart = getStaleTargetWeekStart(
    targetWeekStart,
    timeZone,
  )
  if (expectedTargetWeekStart) {
    throw new AiGenerationStaleWeekError(expectedTargetWeekStart)
  }
}

function selectGenerator(
  context: Awaited<ReturnType<typeof loadAiMenuContextForUser>>,
  scenario: MockScenario,
  seed: string,
) {
  const mockEnabled = isAiMockEnabled()
  if (mockEnabled && scenario === 'empty') {
    return () => Promise.resolve(mockEmptyMenu(context))
  }
  return () => Promise.resolve(planWeeklyMenu(context, seed))
}

function toGenerationFailure(error: unknown) {
  if (error instanceof AiGenerationLimitError) {
    return { ok: false as const, reason: 'rate-limited' as const }
  }
  if (error instanceof AiGenerationInProgressError) {
    return { ok: false as const, reason: 'in-progress' as const }
  }
  if (error instanceof AiGenerationStaleWeekError) {
    return {
      ok: false as const,
      reason: 'stale-week' as const,
      expectedTargetWeekStart: error.expectedTargetWeekStart,
    }
  }
  throw error
}

export async function generateNextWeeklyMenuForUser(
  userId: string,
  input: GenerateNextWeeklyMenuInput,
) {
  const scenario = isAiMockEnabled() ? input.mockScenario : undefined
  const shortCircuit = await mockShortCircuit(scenario, input.timeZone)
  if (shortCircuit) return shortCircuit

  try {
    assertCurrentTarget(input.targetWeekStart, input.timeZone)

    // Context reads stay outside the generation lease.
    const context = await loadAiMenuContextForUser(
      userId,
      input.targetWeekStart,
      input.schedule,
    )
    if (input.previousMenu?.weekStart === input.targetWeekStart) {
      context.previousProposal = input.previousMenu
    }

    const generated = await runAiGenerationWithGuard(
      userId,
      selectGenerator(
        context,
        scenario,
        `${userId}:${input.targetWeekStart}:${input.variant ?? 0}`,
      ),
    )
    assertCurrentTarget(input.targetWeekStart, input.timeZone)
    return { ok: true as const, ...generated }
  } catch (error) {
    return toGenerationFailure(error)
  }
}
