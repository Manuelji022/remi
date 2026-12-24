import type { useAiMenuGeneration } from '#/features/weekly-menu/hooks/useAiMenuGeneration'
import type { usePlannerWeek } from '#/features/weekly-menu/hooks/usePlannerWeek'

// Plain selectors behind the planner view-state hooks (no React state).

export type AiGeneration = ReturnType<typeof useAiMenuGeneration>
export type PlannerWeek = ReturnType<typeof usePlannerWeek>
export type CurrentPreview =
  NonNullable<AiGeneration['preview']> | null | undefined
export type ReadyData = Extract<
  NonNullable<PlannerWeek['data']>,
  { status: 'ready' }
>

export function dateFromWeekStart(weekStart: string): Date {
  const [year, month, day] = weekStart.split('-').map(Number)
  return new Date(year, month - 1, day, 12)
}

// Supply an account only while its AI flow is open (see useFirstRunTour).
export function selectTourUserId(
  userId: string | undefined,
  isAiFlowOpen: boolean,
) {
  return isAiFlowOpen ? userId : undefined
}

export function selectCanAcceptPreview(flags: {
  userId: string | undefined
  hasPreview: boolean
  previewCatalogReady: boolean
  isSessionPending: boolean
  isHydrated: boolean
  isWriting: boolean
}) {
  return Boolean(
    flags.userId &&
    flags.hasPreview &&
    flags.previewCatalogReady &&
    !flags.isSessionPending &&
    flags.isHydrated &&
    !flags.isWriting,
  )
}

export function selectGenerationState(
  state: AiGeneration['state'],
  userId: string | undefined,
) {
  return {
    currentGeneration:
      state.phase === 'error' && state.userId === userId ? state : null,
    scheduleDialog:
      state.phase === 'confirming' || state.phase === 'generating'
        ? state
        : null,
    generatingTargetWeek:
      state.phase === 'generating' && state.userId === userId
        ? state.targetWeekStart
        : null,
  }
}

export function selectWriteState(
  currentAction: PlannerWeek['action'] | null,
  aiGeneration: AiGeneration,
) {
  const isAcceptingPreview =
    currentAction?.kind === 'accept' && currentAction.status === 'pending'
  return {
    isAcceptingPreview,
    isWriting:
      aiGeneration.isGenerating ||
      currentAction?.status === 'pending' ||
      aiGeneration.isPreparing ||
      aiGeneration.isSaving,
  }
}

export function selectLoadState({
  userId,
  data,
  isHydrated,
  isSessionPending,
}: {
  userId: string | undefined
  data: PlannerWeek['data']
  isHydrated: boolean
  isSessionPending: boolean
}) {
  const isLoading =
    !isHydrated ||
    isSessionPending ||
    Boolean(userId && (!data || data.status === 'loading'))
  const loadFailed = Boolean(userId && data?.status === 'error')
  return {
    isLoading,
    loadFailed,
    canWrite:
      Boolean(userId) && !isLoading && !loadFailed && data?.status === 'ready',
  }
}

export function selectWeekDate(
  currentPreview: CurrentPreview,
  generatingTargetWeek: string | null,
  weekOffset: number,
) {
  if (generatingTargetWeek) return dateFromWeekStart(generatingTargetWeek)
  if (currentPreview) return dateFromWeekStart(currentPreview.menu.weekStart)
  const date = new Date()
  date.setDate(date.getDate() + weekOffset * 7)
  return date
}

export function selectVisibleMenu({
  userId,
  readyData,
  currentPreview,
}: {
  userId: string | undefined
  readyData: ReadyData | null
  currentPreview: CurrentPreview
}) {
  if (currentPreview) return currentPreview.menu
  if (!userId) return null
  return readyData?.week.hasSavedMenu ? readyData.week.menu : null
}
