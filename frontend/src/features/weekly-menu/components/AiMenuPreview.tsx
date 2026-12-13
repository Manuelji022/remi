import { TourCallout } from './TourCallout'
import type { useFirstRunTour } from '../hooks/useFirstRunTour'
import { useEffect, useRef } from 'react'
import { ReviewDays } from './ReviewDays'
import { WeekTotals } from './plan-week/WeekTotals'
import './plan-week/plan-week.css'
import './week-review.css'
import { Banner, Button, TextLink } from '#/components/primitives'
import type { Day } from '../constants'
import { scheduleFromMenu } from '../week'
import type { CalendarWeekMenu } from '../week'
import type { MealSlot, Recipe } from '#/features/recipes/recipe'
import { useI18n } from '#/shared/i18n'

interface AiMenuPreviewProps {
  tour: ReturnType<typeof useFirstRunTour>
  menu: CalendarWeekMenu
  recipeNames: Record<string, string>
  unavailableSlots: readonly MealSlot[]
  recipes?: readonly Recipe[]
  isCatalogReady: boolean
  hasCatalogLoadFailed: boolean
  isWriting: boolean
  isAccepting: boolean
  saveError: string | null
  canAccept: boolean
  replacesSavedMenu: boolean
  canGenerateAnother: boolean
  onGenerateAnother: (opener: HTMLElement) => void
  onEditSchedule: () => void
  onDiscard: () => void
  onAccept: () => void
  onRetryCatalog: () => void
  onUpdateRecipe: (day: Day, slot: MealSlot, recipeId: string | null) => void
}

export function AiMenuPreview({
  tour,
  menu,
  recipeNames,
  unavailableSlots,
  recipes,
  isCatalogReady,
  hasCatalogLoadFailed,
  isWriting,
  isAccepting,
  saveError,
  canAccept,
  replacesSavedMenu,
  canGenerateAnother,
  onGenerateAnother,
  onEditSchedule,
  onDiscard,
  onAccept,
  onRetryCatalog,
  onUpdateRecipe,
}: AiMenuPreviewProps) {
  const { t } = useI18n()
  const headingRef = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    if (document.activeElement === document.body) headingRef.current?.focus()
  }, [])

  return (
    <div className="planner-ai-preview">
      <div className="review-sheet">
        <section className="review-main">
          <div className="review-heading">
            <h2 ref={headingRef} tabIndex={-1}>
              {t('review.title')}
            </h2>
            <Button
              variant="secondary"
              onClick={onEditSchedule}
              disabled={isWriting}
            >
              {t('review.editDays')}
            </Button>
            <p aria-live="polite">
              {t(
                saveError ? 'planner.aiPreviewSaveUnconfirmed' : 'review.hint',
              )}
            </p>
          </div>
          {tour.step === 2 && (
            <TourCallout
              step={2}
              title={t('planner.tourReviewTitle')}
              body={t('planner.tourReviewBody')}
              isLast={false}
              onNext={tour.next}
              onSkip={tour.skip}
            />
          )}
          {unavailableSlots.map((slot) => (
            <p className="planner-ai-shortage" key={slot} role="status">
              {t(
                slot === 'lunch'
                  ? 'planner.aiNoLunchRecipes'
                  : 'planner.aiNoDinnerRecipes',
              )}
            </p>
          ))}
          {!isCatalogReady && hasCatalogLoadFailed && (
            <Banner
              tone="error"
              announce
              className="planner-banner"
              action={
                <TextLink onClick={onRetryCatalog}>
                  {t('planner.retryLoad')}
                </TextLink>
              }
            >
              {t('planner.loadErrorBody')}
            </Banner>
          )}
          {!isCatalogReady && !hasCatalogLoadFailed && (
            <Banner tone="info" announce className="planner-banner">
              {t('planner.loadingWeek')}
            </Banner>
          )}
          <ReviewDays
            menu={menu}
            recipeNames={recipeNames}
            recipes={isCatalogReady ? recipes : undefined}
            disabled={isAccepting}
            onUpdateRecipe={onUpdateRecipe}
          />
          <div className="planner-ai-preview-actions">
            <Button
              variant="secondary"
              onClick={(event) => onGenerateAnother(event.currentTarget)}
              disabled={!canGenerateAnother}
            >
              {t('planner.aiGenerateAnother')}
            </Button>
            <Button variant="ghost" onClick={onDiscard} disabled={isWriting}>
              {t('planner.aiDiscardPreview')}
            </Button>
          </div>
        </section>

        {/* The planning screen's summary: a column, or a bar on phones. */}
        <aside className="plan-week-summary review-summary">
          <WeekTotals
            schedule={scheduleFromMenu(menu)}
            label={t('review.summary')}
          />
          <div className="plan-week-footer">
            {saveError && (
              <Banner
                tone="error"
                announce
                action={
                  <TextLink onClick={onAccept} disabled={!canAccept}>
                    {t('planner.retryPreviewSave')}
                  </TextLink>
                }
              >
                {saveError}
              </Banner>
            )}
            {replacesSavedMenu && (
              <p className="plan-week-note">
                {t('planner.aiPreviewReplaceNote')}
              </p>
            )}
            {tour.step === 3 && (
              <TourCallout
                step={3}
                title={t('planner.tourAcceptTitle')}
                body={t('planner.tourAcceptBody')}
                isLast
                onNext={tour.next}
                onSkip={tour.skip}
              />
            )}
            <Button
              className="plan-week-generate review-save"
              variant="primary"
              size="lg"
              onClick={onAccept}
              disabled={!canAccept}
            >
              {t(
                isAccepting
                  ? 'planner.aiSavingPreview'
                  : replacesSavedMenu
                    ? 'review.replace'
                    : 'review.save',
              )}
            </Button>
          </div>
        </aside>
      </div>
    </div>
  )
}
