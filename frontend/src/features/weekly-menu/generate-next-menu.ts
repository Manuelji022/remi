import '@tanstack/react-start/server-only'

import { z } from 'zod'
import {
  aiMockScenarioSchema,
  isAiMockEnabled,
  mockEmptyMenu,
} from '#/features/weekly-menu/ai-mock'
import { planWeeklyMenu } from './menu-planner'
import { loadAiMenuContextForHousehold } from '#/features/weekly-menu/ai-generation-store'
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
  if (scenario === 'stale') {
    return staleWeek(nextCalendarWeekStart(new Date(), timeZone))
  }
  return undefined
}

function staleWeek(expectedTargetWeekStart: string) {
  return {
    ok: false as const,
    reason: 'stale-week' as const,
    expectedTargetWeekStart,
  }
}

/** The answer for a target that is no longer next week. */
function staleTarget(targetWeekStart: string, timeZone: string) {
  const expected = getStaleTargetWeekStart(targetWeekStart, timeZone)
  return expected ? staleWeek(expected) : undefined
}

export async function generateNextWeeklyMenuForHousehold(
  householdId: string,
  input: GenerateNextWeeklyMenuInput,
) {
  const scenario = isAiMockEnabled() ? input.mockScenario : undefined
  const shortCircuit = await mockShortCircuit(scenario, input.timeZone)
  if (shortCircuit) return shortCircuit

  // Checked again after planning: the week can turn while it runs.
  const staleBefore = staleTarget(input.targetWeekStart, input.timeZone)
  if (staleBefore) return staleBefore

  const context = await loadAiMenuContextForHousehold(
    householdId,
    input.targetWeekStart,
    input.schedule,
  )
  if (input.previousMenu?.weekStart === input.targetWeekStart) {
    context.previousProposal = input.previousMenu
  }

  const generated =
    scenario === 'empty'
      ? mockEmptyMenu(context)
      : planWeeklyMenu(
          context,
          `${householdId}:${input.targetWeekStart}:${input.variant ?? 0}`,
        )
  return (
    staleTarget(input.targetWeekStart, input.timeZone) ?? {
      ok: true as const,
      ...generated,
    }
  )
}
