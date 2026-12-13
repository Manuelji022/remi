import { Banner, Button, TextLink } from '#/components/primitives'
import { summarizeWeekMeals } from '#/features/weekly-menu/schedule-domain'
import type { Preferences } from '#/features/weekly-menu/types'
import type { MealSlot } from '#/features/recipes/recipe'
import { useI18n } from '#/shared/i18n'
import { WeekTotals } from './WeekTotals'

interface PlanWeekSummaryProps {
  schedule: Preferences
  replacesSavedMenu: boolean
  missingRecipeSlots: readonly MealSlot[]
  onAddRecipes: () => void
  onConfirm: () => void
}

/** What Remi will plan from the schedule, and the button that plans it. On a
 *  phone it shrinks to one line above the button, pinned to the bottom. */
export function PlanWeekSummary({
  schedule,
  replacesSavedMenu,
  missingRecipeSlots,
  onAddRecipes,
  onConfirm,
}: PlanWeekSummaryProps) {
  const { t } = useI18n()
  const { lunches, dinners } = summarizeWeekMeals(schedule)
  const dishes = lunches + dinners

  return (
    <aside className="plan-week-summary">
      <WeekTotals schedule={schedule} label={t('planWeek.willPlan')} />

      <div className="plan-week-footer">
        {missingRecipeSlots.length > 0 && (
          <Banner
            tone="error"
            announce
            action={
              <TextLink onClick={onAddRecipes}>
                {t('planner.aiAddRecipes')}
              </TextLink>
            }
          >
            {t(
              missingRecipeSlots.length > 1
                ? 'planner.aiMissingBothRecipes'
                : missingRecipeSlots[0] === 'lunch'
                  ? 'planner.aiMissingLunchRecipes'
                  : 'planner.aiMissingDinnerRecipes',
            )}
          </Banner>
        )}
        {replacesSavedMenu && (
          <p className="plan-week-note">{t('planner.aiReplaceNote')}</p>
        )}
        {dishes === 0 && (
          <p className="plan-week-note">{t('planWeek.nothingToCook')}</p>
        )}
        <Button
          className="plan-week-generate"
          variant="primary"
          size="lg"
          leadingIcon="let-remi-choose"
          disabled={dishes === 0}
          onClick={onConfirm}
        >
          {t('planner.generateMenu')}
        </Button>
      </div>
    </aside>
  )
}
