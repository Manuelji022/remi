import type { PlanningScope } from '#/features/weekly-menu/types'

export type PreferencesPanelTab = 'schedule' | 'recipes'

// The editor offers the home scopes; `none` comes from the week planner.
export const PLANNING_SCOPE_OPTIONS: Exclude<PlanningScope, 'none'>[] = [
  'lunch',
  'dinner',
  'both',
]
