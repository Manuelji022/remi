import type { ComponentProps } from 'react'
import type { usePlannerGeneration } from '#/features/weekly-menu/hooks/usePlannerGeneration'
import type { AiGenerationState } from '#/features/weekly-menu/hooks/useAiMenuGeneration'
import { PlanWeekScreen } from './plan-week/PlanWeekScreen'
import { DiscardPreviewDialog } from './DiscardPreviewDialog'
import { GenerateAnotherDialog } from './GenerateAnotherDialog'
import { RecipesNeededDialog } from './RecipesNeededDialog'

type ScheduleScreenProps = ComponentProps<typeof PlanWeekScreen>

interface PlannerDialogsProps {
  generation: ReturnType<typeof usePlannerGeneration>
  tour: ScheduleScreenProps['tour']
  // Set while a schedule is being confirmed or generated.
  scheduleDialog: Extract<
    AiGenerationState,
    { phase: 'confirming' | 'generating' }
  > | null
  hasPreview: boolean
  showDiscard: boolean
  onKeepPreview: () => void
  onDiscardPreview: () => void
  isDiscardSaving: boolean
  isSaveUnconfirmed: boolean
}

export function PlannerDialogs({
  generation,
  tour,
  scheduleDialog,
  hasPreview,
  showDiscard,
  onKeepPreview,
  onDiscardPreview,
  isDiscardSaving,
  isSaveUnconfirmed,
}: PlannerDialogsProps) {
  // Generating closes the screen: the planner shows its own progress.
  const schedule =
    scheduleDialog?.phase === 'confirming' ? scheduleDialog : null
  return (
    <>
      {schedule && (
        <PlanWeekScreen
          tour={tour}
          schedule={schedule.draft}
          source={schedule.source}
          targetWeekStart={schedule.targetWeekStart}
          replacesSavedMenu={schedule.replacesSavedMenu}
          missingRecipeSlots={generation.missingRecipeSlots}
          returnFocusTo={generation.scheduleOpenerRef.current}
          onAddRecipes={generation.openRecipes}
          onCancel={generation.cancelScheduleConfirmation}
          onConfirm={() => void generation.confirmGenerationSchedule()}
          onChangeMeals={generation.updateScheduleMeals}
        />
      )}

      {generation.showRecipesNotice && (
        <RecipesNeededDialog
          returnFocusTo={generation.scheduleOpenerRef.current}
          onAddRecipes={generation.openRecipes}
          onClose={generation.closeRecipesNotice}
        />
      )}

      {generation.showGenerateAnother && hasPreview && (
        <GenerateAnotherDialog
          returnFocusTo={generation.generateAnotherOpenerRef.current}
          onCancel={generation.cancelGenerateAnother}
          onConfirm={generation.startGenerateAnother}
        />
      )}

      {showDiscard && (
        <DiscardPreviewDialog
          onKeep={onKeepPreview}
          onDiscard={onDiscardPreview}
          isSaving={isDiscardSaving}
          isSaveUnconfirmed={isSaveUnconfirmed}
        />
      )}
    </>
  )
}
