import { Banner, Button, Icon, TextLink } from '#/components/primitives'
import { DAYS } from '#/features/weekly-menu/constants'
import {
  dayMealsOf,
  summarizeWeekMeals,
} from '#/features/weekly-menu/schedule-domain'
import type { Preferences } from '#/features/weekly-menu/types'
import type { MealSlot } from '#/features/recipes/recipe'
import { useI18n } from '#/shared/i18n'
import { dayInSentence } from './day-in-sentence'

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
  const { locale, t } = useI18n()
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
  const mealsOut = new Intl.ListFormat(locale, { type: 'conjunction' }).format(
    summary.mealsOut.map(({ day, slot }) => {
      return t('planWeek.mealOut', {
        day: dayInSentence(t(`days.${day}`), locale),
        slot: t(`slots.${slot}`).toLocaleLowerCase(locale),
      })
    }),
  )

  // 1 January 2024 is a Monday: the narrow weekday is "L … D" or "M … S".
  const initials = new Intl.DateTimeFormat(locale, { weekday: 'narrow' })

  return (
    <aside className="plan-week-summary">
      <div className="plan-week-total" aria-live="polite">
        <p className="plan-week-will-plan">{t('planWeek.willPlan')}</p>
        <p className="plan-week-dishes">{dishesLabel}</p>
        <p className="plan-week-split">
          <strong>{lunches}</strong> · <strong>{dinners}</strong>{' '}
          {t('planWeek.atHome')}
        </p>
      </div>

      <p className="plan-week-compact">
        <strong>{dishesLabel}</strong> · {lunches} · {dinners}
      </p>

      <div className="plan-week-map" aria-hidden="true">
        {DAYS.map((day, index) => {
          const meals = dayMealsOf(schedule, day)
          return (
            <div key={day}>
              <span>{initials.format(new Date(2024, 0, 1 + index))}</span>
              <i data-meal="lunch" data-home={meals.lunch === 'home'} />
              <i data-meal="dinner" data-home={meals.dinner === 'home'} />
            </div>
          )
        })}
      </div>

      {(summary.officeDays.length > 0 || summary.mealsOut.length > 0) && (
        <ul className="plan-week-facts">
          {summary.officeDays.length > 0 && (
            <li>
              <Icon name="office" size="sm" />
              <span>
                <strong>
                  {count(
                    summary.officeDays.length,
                    'planWeek.officeDaysOne',
                    'planWeek.officeDaysOther',
                  )}
                </strong>{' '}
                · {t('planWeek.officeNote')}
              </span>
            </li>
          )}
          {summary.mealsOut.length > 0 && (
            <li>
              <Icon name="eating-out" size="sm" />
              <span>
                <strong>
                  {count(
                    summary.mealsOut.length,
                    'planWeek.mealsOutOne',
                    'planWeek.mealsOutOther',
                  )}
                </strong>{' '}
                · {mealsOut}
              </span>
            </li>
          )}
        </ul>
      )}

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
