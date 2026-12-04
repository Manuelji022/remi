import { Banner, Button, TextLink } from '#/components/primitives'
import { summarizeWeekMeals } from '#/features/weekly-menu/schedule-domain'
import type { Preferences } from '#/features/weekly-menu/types'
import type { MealSlot } from '#/features/recipes/recipe'
import { useI18n } from '#/shared/i18n'

interface PlanWeekSummaryProps {
  schedule: Preferences
  replacesSavedMenu: boolean
  missingRecipeSlots: readonly MealSlot[]
  onAddRecipes: () => void
  onConfirm: () => void
}

/** What Remi will plan from the schedule, and the button that plans it. On a
 *  phone it is pinned to the bottom. */
export function PlanWeekSummary({
  schedule,
  replacesSavedMenu,
  missingRecipeSlots,
  onAddRecipes,
  onConfirm,
}: PlanWeekSummaryProps) {
  const { t } = useI18n()
  const summary = summarizeWeekMeals(schedule)
  const dishes = summary.lunches + summary.dinners
  const count = (
    value: number,
    one: Parameters<typeof t>[0],
    other: Parameters<typeof t>[0],
  ) => (value === 1 ? t(one) : t(other, { count: value }))
  const lunches = count(
    summary.lunches,
    'planWeek.lunchesOne',
    'planWeek.lunchesOther',
  )
  const dinners = count(
    summary.dinners,
    'planWeek.dinnersOne',
    'planWeek.dinnersOther',
  )
  const dishesLabel = count(
    dishes,
    'planWeek.dishesOne',
    'planWeek.dishesOther',
  )

  return (
    <aside className="plan-week-summary">
      <p className="plan-week-compact" aria-live="polite">
        <strong>{dishesLabel}</strong> · {lunches} · {dinners}
      </p>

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
