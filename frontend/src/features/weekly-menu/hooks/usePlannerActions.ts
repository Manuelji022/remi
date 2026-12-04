import { useToast } from '#/components/primitives'
import { useI18n } from '#/shared/i18n'
import type { MealSlot } from '#/features/recipes/recipe'
import type { Day } from '#/features/weekly-menu/constants'
import type { useAiMenuGeneration } from '#/features/weekly-menu/hooks/useAiMenuGeneration'
import type { usePlannerWeek } from '#/features/weekly-menu/hooks/usePlannerWeek'
import type { ReadyData } from '#/features/weekly-menu/planner-view'
import { calendarWeekOffset } from '#/features/weekly-menu/hooks/usePlannerWeekNavigation'

type AiGeneration = ReturnType<typeof useAiMenuGeneration>

interface PlannerActionsOptions {
  userId: string | undefined
  plannerWeek: ReturnType<typeof usePlannerWeek>
  aiGeneration: AiGeneration
  readyData: ReadyData | null
  currentPreview: NonNullable<AiGeneration['preview']> | null | undefined
  isWriting: boolean
  setWeekOffset: (offset: number) => void
}

// User actions of the planner: retry, accept the preview and edit its
// recipes.
export function usePlannerActions({
  userId,
  plannerWeek,
  aiGeneration,
  readyData,
  currentPreview,
  isWriting,
  setWeekOffset,
}: PlannerActionsOptions) {
  const { t } = useI18n()
  const toast = useToast()

  function handleRetryLoad() {
    if (!isWriting) plannerWeek.retry()
  }

  async function acceptPreview() {
    const current = currentPreview
    const catalog = readyData
    if (
      !current ||
      !userId ||
      !catalog ||
      catalog.weekStart !== current.weekStart ||
      isWriting ||
      plannerWeek.ownsAccept({ userId, weekStart: current.weekStart })
    )
      return
    const accepted = await aiGeneration.accept((menu) =>
      plannerWeek.acceptPreview(menu, catalog.recipes),
    )
    if (accepted) {
      toast({ message: t('planner.menuSaved'), tone: 'success' })
      setWeekOffset(calendarWeekOffset(current.weekStart))
    }
  }

  function handlePreviewRecipeChange(
    day: Day,
    slot: MealSlot,
    recipeId: string | null,
  ) {
    if (
      userId &&
      currentPreview &&
      plannerWeek.ownsAccept({
        userId,
        weekStart: currentPreview.menu.weekStart,
      })
    )
      return
    aiGeneration.updateRecipe(day, slot, recipeId, readyData?.recipes ?? [])
  }

  return {
    handleRetryLoad,
    acceptPreview,
    handlePreviewRecipeChange,
  }
}
