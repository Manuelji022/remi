import { z } from 'zod'
import type { MenuPlanContext, MenuPlanResult } from './menu-planner'
import { menuForTargetSchedule } from '#/features/weekly-menu/ai-schedule'

export const aiMockScenarioSchema = z.enum([
  'error',
  'rate-limited',
  'in-progress',
  'stale',
  'empty',
])

export function isAiMockEnabled(): boolean {
  return (
    process.env.AI_WEEKLY_MENU_MOCK === 'true' &&
    process.env.NODE_ENV !== 'production'
  )
}

export function mockEmptyMenu(context: MenuPlanContext): MenuPlanResult {
  return {
    menu: menuForTargetSchedule(context.targetWeekStart, context.schedule),
    recipeNames: Object.fromEntries(
      context.recipes.map(({ id, name }) => [id, name]),
    ),
    unavailableSlots: ['lunch', 'dinner'],
  }
}
