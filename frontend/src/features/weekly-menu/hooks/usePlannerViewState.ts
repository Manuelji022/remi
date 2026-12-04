import { calendarWeekOffset } from '#/features/weekly-menu/hooks/usePlannerWeekNavigation'
import {
  selectCanAcceptPreview,
  selectGenerationState,
  selectLoadState,
  selectTourUserId,
  selectVisibleMenu,
  selectWeekDate,
  selectWriteState,
} from '#/features/weekly-menu/planner-view'
import type {
  AiGeneration,
  CurrentPreview,
  PlannerWeek,
  ReadyData,
} from '#/features/weekly-menu/planner-view'
import { shoppingList } from '#/features/weekly-menu/shopping'
import { isWeekLocked } from '#/features/weekly-menu/week'
import { weekLockEnabled } from '#/features/weekly-menu/feature-flags'
import { useI18n } from '#/shared/i18n'

interface PlannerStatusOptions {
  userId: string | undefined
  isSessionPending: boolean
  isHydrated: boolean
  viewedWeek: string
  aiGeneration: AiGeneration
  currentPreview: CurrentPreview
  plannerWeek: PlannerWeek
}

// Loading, writing and error status of the planner and its AI generation.
// Pure derivation: no state or effects of its own.
export function usePlannerStatus({
  userId,
  isSessionPending,
  isHydrated,
  viewedWeek,
  aiGeneration,
  currentPreview,
  plannerWeek,
}: PlannerStatusOptions) {
  const { t } = useI18n()
  const { data, action } = plannerWeek
  const activeWeekStart = currentPreview?.menu.weekStart ?? viewedWeek
  const readyData = data?.status === 'ready' ? data : null
  const currentAction = action?.weekStart === activeWeekStart ? action : null
  const { currentGeneration, scheduleDialog, generatingTargetWeek } =
    selectGenerationState(aiGeneration.state, userId)
  const { isAcceptingPreview, isWriting } = selectWriteState(
    currentAction,
    aiGeneration,
  )
  const { isLoading, loadFailed, canWrite } = selectLoadState({
    userId,
    data,
    isHydrated,
    isSessionPending,
  })
  const previewCatalogReady = Boolean(
    currentPreview && readyData?.weekStart === currentPreview.menu.weekStart,
  )
  const previewSaveError =
    currentGeneration?.reason === 'save' ? t('planner.previewSaveError') : null
  const canAcceptPreview = selectCanAcceptPreview({
    userId,
    hasPreview: Boolean(currentPreview),
    previewCatalogReady,
    isSessionPending,
    isHydrated,
    isWriting,
  })
  const canGenerateAnother = canAcceptPreview && aiGeneration.canRegenerate

  return {
    readyData,
    currentAction,
    currentGeneration,
    scheduleDialog,
    generatingTargetWeek,
    isGenerating: aiGeneration.isGenerating,
    isAcceptingPreview,
    isSavingPreview: aiGeneration.isSaving || isAcceptingPreview,
    tourUserId: selectTourUserId(
      userId,
      Boolean(
        scheduleDialog || currentPreview || aiGeneration.hasUnsavedPreview,
      ),
    ),
    isWriting,
    isLoading,
    loadFailed,
    canWrite,
    previewCatalogReady,
    previewSaveError,
    canAcceptPreview,
    canGenerateAnother,
  }
}

interface PlannerWeekViewOptions {
  userId: string | undefined
  readyData: ReadyData | null
  currentPreview: CurrentPreview
  generatingTargetWeek: string | null
  weekOffset: number
  unlockedWeek: string | null
  viewedWeek: string
}

// What the planner shows for the viewed week: header labels, the visible menu,
// lock state and the shopping list. Pure derivation.
export function usePlannerWeekView({
  userId,
  readyData,
  currentPreview,
  generatingTargetWeek,
  weekOffset,
  unlockedWeek,
  viewedWeek,
}: PlannerWeekViewOptions) {
  const { formatWeekRange } = useI18n()
  const selectedWeekDate = selectWeekDate(
    currentPreview,
    generatingTargetWeek,
    weekOffset,
  )
  const visibleMenu = selectVisibleMenu({
    userId,
    readyData,
    currentPreview,
  })
  const isLocked = Boolean(
    weekLockEnabled &&
    visibleMenu &&
    !currentPreview &&
    !generatingTargetWeek &&
    isWeekLocked(viewedWeek, new Date()) &&
    unlockedWeek !== viewedWeek,
  )
  const shoppingEnabled = Boolean(
    userId && !currentPreview && readyData?.week.hasSavedMenu,
  )

  return {
    selectedWeekDate,
    weekRange: formatWeekRange(selectedWeekDate),
    displayedWeekOffset: generatingTargetWeek
      ? calendarWeekOffset(generatingTargetWeek)
      : weekOffset,
    visibleMenu,
    isLocked,
    shoppingEnabled,
    lines:
      shoppingEnabled && readyData
        ? shoppingList(readyData.week.menu, readyData.recipes)
        : [],
  }
}
