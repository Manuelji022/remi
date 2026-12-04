import { useId } from 'react'
import type { useFirstRunTour } from '../../hooks/useFirstRunTour'
import type { ScheduleSource } from '../../hooks/useAiMenuGeneration'
import { TourCallout } from '../TourCallout'
import { PlanWeekSummary } from './PlanWeekSummary'
import { Button, Icon, SegmentedControl } from '#/components/primitives'
import { Dialog } from '#/components/primitives/Dialog'
import { DAYS } from '#/features/weekly-menu/constants'
import type { Day } from '#/features/weekly-menu/constants'
import { dateFromWeekStart } from '#/features/weekly-menu/planner-view'
import { dayMealsOf } from '#/features/weekly-menu/schedule-domain'
import type {
  DayMeals,
  DinnerPlace,
  LunchPlace,
} from '#/features/weekly-menu/schedule-domain'
import type { Preferences } from '#/features/weekly-menu/types'
import type { MealSlot } from '#/features/recipes/recipe'
import type { IconName } from '#/components/primitives'
import { useI18n } from '#/shared/i18n'
import { dayInSentence } from './day-in-sentence'
import './plan-week.css'

const PLACES = {
  home: { icon: 'home', label: 'planWeek.home' },
  office: { icon: 'office', label: 'planWeek.office' },
  out: { icon: 'eating-out', label: 'planWeek.out' },
} as const satisfies Record<
  LunchPlace,
  { icon: IconName; label: `planWeek.${string}` }
>
const LUNCH_PLACES: readonly LunchPlace[] = ['home', 'office', 'out']
const DINNER_PLACES: readonly DinnerPlace[] = ['home', 'out']
const BODY = {
  current: 'planWeek.bodyCurrent',
  saved: 'planWeek.bodySaved',
  none: 'planWeek.bodyNone',
} as const

interface PlanWeekScreenProps {
  tour: ReturnType<typeof useFirstRunTour>
  schedule: Preferences
  source: ScheduleSource
  targetWeekStart: string
  replacesSavedMenu: boolean
  missingRecipeSlots: readonly MealSlot[]
  returnFocusTo: HTMLElement | null
  onAddRecipes: () => void
  onCancel: () => void
  onConfirm: () => void
  onChangeMeals: (day: Day, meals: DayMeals) => void
}

/** Full-screen step before generating: where each meal of next week is
 *  eaten. Paper: Onboarding / "Semana siguiente · tu semana". */
export function PlanWeekScreen({
  tour,
  schedule,
  source,
  targetWeekStart,
  replacesSavedMenu,
  missingRecipeSlots,
  returnFocusTo,
  onAddRecipes,
  onCancel,
  onConfirm,
  onChangeMeals,
}: PlanWeekScreenProps) {
  const { locale, t, formatWeekRange, formatShortDate } = useI18n()
  const titleId = useId()
  const monday = dateFromWeekStart(targetWeekStart)
  const range = formatWeekRange(monday)

  function placeOption<T extends LunchPlace>(place: T) {
    return {
      value: place,
      label: (
        <>
          <Icon name={PLACES[place].icon} size="sm" />
          <span className="plan-week-option-text">
            {t(PLACES[place].label)}
          </span>
        </>
      ),
    }
  }

  return (
    <Dialog
      bare
      className="plan-week"
      labelledBy={titleId}
      returnFocusTo={returnFocusTo}
      onDismiss={onCancel}
    >
      <header className="plan-week-bar">
        <span className="plan-week-logo" translate="no" aria-hidden="true">
          remi
        </span>
        <p className="plan-week-range">
          <Icon name="week" size="sm" />
          {t('planWeek.weekRange', range)}
        </p>
        <Button className="plan-week-cancel" variant="ghost" onClick={onCancel}>
          {t('planWeek.cancel')}
        </Button>
        <Button
          className="plan-week-close"
          variant="ghost"
          iconOnly
          icon="close"
          aria-label={t('planWeek.cancel')}
          onClick={onCancel}
        />
      </header>

      <div className="plan-week-sheet">
        <section className="plan-week-main">
          <div className="plan-week-heading">
            <h2 id={titleId}>{t('planWeek.title')}</h2>
            <p>{t(BODY[source])}</p>
          </div>

          <ul className="plan-week-legend" aria-hidden="true">
            {LUNCH_PLACES.map((place) => (
              <li key={place}>
                <Icon name={PLACES[place].icon} size="sm" />
                {t(
                  place === 'home'
                    ? 'planWeek.legendHome'
                    : PLACES[place].label,
                )}
              </li>
            ))}
          </ul>

          <table className="plan-week-table">
            <thead>
              <tr>
                <th scope="col">
                  <span className="plan-week-day-heading">
                    {t('planWeek.day')}
                  </span>
                </th>
                <th scope="col">
                  <Icon name="lunch" size="sm" />
                  {t('slots.lunch')}
                </th>
                <th scope="col">
                  <Icon name="dinner" size="sm" />
                  {t('slots.dinner')}
                </th>
              </tr>
            </thead>
            <tbody>
              {DAYS.map((day, index) => {
                const meals = dayMealsOf(schedule, day)
                const date = new Date(monday)
                date.setDate(monday.getDate() + index)
                const dayName = t(`days.${day}`)
                const inSentence = dayInSentence(dayName, locale)
                return (
                  <tr key={day}>
                    <th scope="row">
                      <span className="plan-week-day">{dayName}</span>
                      <span className="plan-week-date">
                        {formatShortDate(date)}
                      </span>
                    </th>
                    <td className="plan-week-lunch">
                      <SegmentedControl
                        label={t('planWeek.lunchOf', { day: inSentence })}
                        options={LUNCH_PLACES.map(placeOption)}
                        value={meals.lunch}
                        onChange={(lunch) =>
                          onChangeMeals(day, { ...meals, lunch })
                        }
                      />
                    </td>
                    <td className="plan-week-dinner">
                      <SegmentedControl
                        label={t('planWeek.dinnerOf', { day: inSentence })}
                        options={DINNER_PLACES.map(placeOption)}
                        value={meals.dinner}
                        onChange={(dinner) =>
                          onChangeMeals(day, { ...meals, dinner })
                        }
                      />
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          {tour.step === 1 && (
            <TourCallout
              step={1}
              title={t('planner.tourScheduleTitle')}
              body={t('planner.tourScheduleBody')}
              isLast={false}
              onNext={tour.next}
              onSkip={tour.skip}
            />
          )}
        </section>

        <PlanWeekSummary
          schedule={schedule}
          replacesSavedMenu={replacesSavedMenu}
          missingRecipeSlots={missingRecipeSlots}
          onAddRecipes={onAddRecipes}
          onConfirm={onConfirm}
        />
      </div>
    </Dialog>
  )
}
