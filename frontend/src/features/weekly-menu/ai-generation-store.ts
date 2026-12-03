import '@tanstack/react-start/server-only'

import { shiftWeekStart } from '#/features/weekly-menu/week'
import type { MenuPlanContext } from './menu-planner'
import { listRecipesForUser } from '#/features/recipes/store'
import { loadMenuWeekForUser } from '#/features/weekly-menu/store'
import type { TargetWeekSchedule } from '#/features/weekly-menu/ai-schedule'

export class AiGenerationStaleWeekError extends Error {
  constructor(readonly expectedTargetWeekStart: string) {
    super('AI generation target Calendar Week is stale')
    this.name = 'AiGenerationStaleWeekError'
  }
}

export async function loadAiMenuContextForUser(
  userId: string,
  targetWeekStart: string,
  schedule: TargetWeekSchedule,
): Promise<MenuPlanContext> {
  const historyStarts = Array.from({ length: 4 }).reduce<string[]>(
    (weeks) => [...weeks, shiftWeekStart(weeks.at(-1) ?? targetWeekStart, -1)],
    [],
  )
  const [recipes, history] = await Promise.all([
    listRecipesForUser(userId),
    Promise.all(historyStarts.map((week) => loadMenuWeekForUser(userId, week))),
  ])
  return {
    targetWeekStart,
    schedule,
    recipes,
    history: history.map((week) => week.menu),
  }
}
