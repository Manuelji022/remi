import { useNavigate } from '@tanstack/react-router'
import './weekly-menu-planner.css'
import { useEffect, useState } from 'react'
import { PlannerHeader } from '../components/PlannerHeader'
import { PlannerContent } from '../components/PlannerContent'
import { PlannerDialogs } from '../components/PlannerDialogs'
import { PlannerFeedback } from '../components/PlannerFeedback'
import {
  ShoppingDrawer,
  useCheckedIngredients,
} from '../components/ShoppingDrawer'
import { getLocalizedPath, useI18n } from '#/shared/i18n'
import { captureBrowserEvent } from '#/shared/analytics/browser'
import { InvitationBanner } from '#/features/household/components/InvitationBanner'
import { useHouseholdWatch } from '#/features/household/hooks/useHouseholdWatch'
import { useAiMenuGeneration } from '#/features/weekly-menu/hooks/useAiMenuGeneration'
import { useFirstRunTour } from '#/features/weekly-menu/hooks/useFirstRunTour'
import { useGenerateOnArrival } from '#/features/weekly-menu/hooks/useGenerateOnArrival'
import { useLegacyPlannerStorage } from '#/features/weekly-menu/hooks/useLegacyPlannerStorage'
import { useLegacyRecipeMigration } from '#/features/weekly-menu/hooks/useLegacyRecipeMigration'
import {
  usePlannerWeekNavigation,
  usePreviewDiscardGuard,
} from '#/features/weekly-menu/hooks/usePlannerWeekNavigation'
import { usePlannerGeneration } from '#/features/weekly-menu/hooks/usePlannerGeneration'
import { usePlannerActions } from '#/features/weekly-menu/hooks/usePlannerActions'
import {
  usePlannerStatus,
  usePlannerWeekView,
} from '#/features/weekly-menu/hooks/usePlannerViewState'
import { usePlannerWeek } from '#/features/weekly-menu/hooks/usePlannerWeek'
import { viewWeekStart } from '#/features/weekly-menu/week'

export function WeeklyMenuPlanner({ userId }: { userId: string }) {
  const { revision, isSameHousehold } = useHouseholdWatch()

  // Another household: start over, so that no recipe, week or preview of the
  // old one remains.
  return (
    <Planner key={revision} userId={userId} isSameHousehold={isSameHousehold} />
  )
}

function Planner({
  userId,
  isSameHousehold,
}: {
  userId: string
  isSameHousehold: () => Promise<boolean>
}) {
  const [isShoppingOpen, setIsShoppingOpen] = useState(false)
  const { checkedIngredients, toggleIngredient } = useCheckedIngredients()
  const { weekOffset, setWeekOffset, onPreviewWeek } =
    usePlannerWeekNavigation()
  const { isHydrated, legacyCustomRecipes, clearLegacyCustomRecipes } =
    useLegacyPlannerStorage()
  const navigate = useNavigate()
  const { locale } = useI18n()
  const onboardingPath = getLocalizedPath('/onboarding', locale)
  const openOnboardingRecipes = () =>
    void navigate({ to: onboardingPath, search: { step: 'recipes' } })
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone
  const aiGeneration = useAiMenuGeneration({ userId, timeZone, onPreviewWeek })
  const currentPreview =
    aiGeneration.preview?.userId === userId ? aiGeneration.preview : null
  const hasUnsavedPreview = aiGeneration.hasUnsavedPreview
  const viewedWeek =
    currentPreview?.menu.weekStart ?? viewWeekStart(new Date(), weekOffset)
  const plannerWeek = usePlannerWeek({
    userId,
    weekStart: viewedWeek,
    enabled: isHydrated,
    canStillSave: isSameHousehold,
  })
  const {
    readyData,
    currentGeneration,
    scheduleDialog,
    generatingTargetWeek,
    isGenerating,
    isAcceptingPreview,
    isSavingPreview,
    tourUserId,
    isWriting,
    isLoading,
    loadFailed,
    canWrite,
    previewCatalogReady,
    previewSaveError,
    canAcceptPreview,
    canGenerateAnother,
  } = usePlannerStatus({
    userId,
    isSessionPending: false,
    isHydrated,
    viewedWeek,
    aiGeneration,
    currentPreview,
    plannerWeek,
  })
  const tour = useFirstRunTour(tourUserId)
  const {
    weekRange,
    displayedWeekOffset,
    visibleMenu,
    shoppingEnabled,
    lines,
  } = usePlannerWeekView({
    userId,
    readyData,
    currentPreview,
    generatingTargetWeek,
    weekOffset,
  })

  const {
    isDiscardDialogOpen,
    openDiscardConfirmation,
    handleWeekNavigation,
    keepPreview,
    discardPreview,
  } = usePreviewDiscardGuard({
    hasUnsavedPreview,
    previewWeekStart: currentPreview?.menu.weekStart ?? null,
    isSavingPreview,
    discardPreview: aiGeneration.discard,
    setWeekOffset,
  })

  const generation = usePlannerGeneration({
    userId,
    aiGeneration,
    plannerWeek,
    tour,
    currentPreview,
    readyRecipes: readyData?.recipes ?? null,
    canWrite,
    isWriting,
    canGenerateAnother,
    onOpenRecipes: openOnboardingRecipes,
  })

  useGenerateOnArrival(
    canWrite && !isWriting && !currentPreview,
    generation.handleGenerateMenu,
  )

  useLegacyRecipeMigration({
    userId,
    legacyCustomRecipes,
    onMigrated: clearLegacyCustomRecipes,
  })

  useEffect(() => {
    setIsShoppingOpen(false)
  }, [userId, viewedWeek])

  const { handleRetryLoad, acceptPreview, handlePreviewRecipeChange } =
    usePlannerActions({
      userId,
      plannerWeek,
      aiGeneration,
      readyData,
      currentPreview,
      isWriting,
      setWeekOffset,
    })

  return (
    <main className="planner-page" id="main">
      <section className="planner-shell" aria-labelledby="planner-title">
        <PlannerHeader
          weekRange={weekRange}
          weekOffset={displayedWeekOffset}
          isWriting={isWriting}
          canWrite={canWrite}
          hasPreview={Boolean(currentPreview)}
          shoppingCount={lines.length}
          isShoppingDisabled={!shoppingEnabled || isWriting}
          isShoppingOpen={isShoppingOpen}
          isGenerating={isGenerating}
          isPreparingSchedule={aiGeneration.isPreparing}
          onNavigate={handleWeekNavigation}
          onOpenShopping={() => {
            if (isShoppingOpen) return
            setIsShoppingOpen(true)
            captureBrowserEvent('shopping_list_viewed')
          }}
          onAddRecipes={openOnboardingRecipes}
          onGenerateMenu={generation.handleGenerateMenu}
          onGenerateButtonRef={(button) => {
            generation.scheduleHeaderButtonRef.current = button
          }}
        />

        <InvitationBanner userId={userId} />

        <PlannerFeedback
          generationReason={currentGeneration?.reason}
          canWrite={canWrite}
          isWriting={isWriting}
          onRetrySchedule={() => {
            void generation.openGenerationSchedule(
              undefined,
              'new',
              currentGeneration?.targetWeekStart,
              undefined,
              generation.scheduleHeaderButtonRef.current,
            )
          }}
          onRetryGeneration={generation.handleRetryGeneration}
        />

        <PlannerContent
          generatingTargetWeek={generatingTargetWeek}
          isLoading={isLoading}
          loadFailed={loadFailed}
          onRetryLoad={handleRetryLoad}
          tour={tour}
          currentPreview={currentPreview}
          readyData={readyData}
          previewCatalogReady={previewCatalogReady}
          isWriting={isWriting}
          isAcceptingPreview={isAcceptingPreview}
          previewSaveError={previewSaveError}
          canAcceptPreview={canAcceptPreview}
          canGenerateAnother={canGenerateAnother}
          isGenerating={isGenerating}
          visibleMenu={visibleMenu}
          onGenerateAnother={generation.handleGenerateAnother}
          onEditSchedule={generation.editSchedule}
          onDiscard={openDiscardConfirmation}
          onAccept={() => void acceptPreview()}
          viewedWeek={viewedWeek}
          canWrite={canWrite}
          onUpdateRecipe={handlePreviewRecipeChange}
        />
      </section>

      {isShoppingOpen && shoppingEnabled && (
        <ShoppingDrawer
          lines={lines}
          checklistId={JSON.stringify([userId, viewedWeek])}
          checkedIngredients={checkedIngredients}
          onToggleIngredient={toggleIngredient}
          weekRange={weekRange}
          onClose={() => setIsShoppingOpen(false)}
        />
      )}

      <PlannerDialogs
        generation={generation}
        tour={tour}
        scheduleDialog={scheduleDialog}
        hasPreview={Boolean(currentPreview)}
        showDiscard={isDiscardDialogOpen}
        onKeepPreview={keepPreview}
        onDiscardPreview={discardPreview}
        isDiscardSaving={isSavingPreview}
        isSaveUnconfirmed={Boolean(previewSaveError)}
      />
    </main>
  )
}
