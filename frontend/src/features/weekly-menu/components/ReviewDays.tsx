import {
  Badge,
  Button,
  Icon,
  Menu,
  MenuDivider,
  MenuItem,
} from '#/components/primitives'
import { DAYS } from '#/features/weekly-menu/constants'
import type { Day } from '#/features/weekly-menu/constants'
import { dateFromWeekStart } from '#/features/weekly-menu/planner-view'
import { dayTiming, showMenuDay } from '#/features/weekly-menu/week'
import type { CalendarWeekMenu, ShownMeal } from '#/features/weekly-menu/week'
import type { MealSlot, Recipe } from '#/features/recipes/recipe'
import { useI18n } from '#/shared/i18n'
import './review-days.css'

const SLOTS: readonly MealSlot[] = ['lunch', 'dinner']

interface ReviewDaysProps {
  menu: CalendarWeekMenu
  recipeNames: Record<string, string>
  /** Missing until the week's catalog has loaded: meals are then read only. */
  recipes?: readonly Recipe[]
  disabled: boolean
  onUpdateRecipe: (day: Day, slot: MealSlot, recipeId: string | null) => void
}

/** The week under review as one list, Monday first: where each meal is eaten
 *  and what is cooked. A recipe opens its alternatives. */
export function ReviewDays({
  menu,
  recipeNames,
  recipes,
  disabled,
  onUpdateRecipe,
}: ReviewDaysProps) {
  const { t, locale, formatShortDate } = useI18n()
  const collator = new Intl.Collator(locale, {
    sensitivity: 'base',
    numeric: true,
  })
  const sorted =
    recipes && [...recipes].sort((a, b) => collator.compare(a.name, b.name))
  const monday = dateFromWeekStart(menu.weekStart)
  const now = new Date()

  return (
    <div className="review-week">
      <div className="review-columns" aria-hidden="true">
        <span>{t('planWeek.day')}</span>
        <span>
          <Icon name="lunch" size="sm" />
          {t('slots.lunch')}
        </span>
        <span>
          <Icon name="dinner" size="sm" />
          {t('slots.dinner')}
        </span>
      </div>
      <ol className="review-days">
        {DAYS.map((day, index) => {
          const plan = menu.days[day]
          const shown = showMenuDay(plan, recipeNames)
          const isToday = dayTiming(menu.weekStart, index, now) === 'today'
          const date = new Date(monday)
          date.setDate(monday.getDate() + index)
          const dayName = t(`days.${day}`)
          return (
            <li
              aria-current={isToday ? 'date' : undefined}
              className="review-day"
              data-day={index}
              key={day}
            >
              <div className="review-day-name">
                <h3>
                  {dayName}{' '}
                  <span className="review-date">{formatShortDate(date)}</span>
                </h3>
                {isToday && <Badge>{t('planner.dayToday')}</Badge>}
              </div>
              {SLOTS.map((slot) => (
                <ReviewSlot
                  dayName={dayName}
                  disabled={disabled}
                  key={slot}
                  meal={shown[slot]}
                  recipeId={
                    slot === 'lunch' ? plan.lunchRecipeId : plan.dinnerRecipeId
                  }
                  recipes={sorted?.filter((r) => r.slots.includes(slot))}
                  slot={slot}
                  onChange={(recipeId) => onUpdateRecipe(day, slot, recipeId)}
                />
              ))}
            </li>
          )
        })}
      </ol>
    </div>
  )
}

interface ReviewSlotProps {
  dayName: string
  slot: MealSlot
  meal: ShownMeal
  recipeId: string | null
  recipes?: readonly Recipe[]
  disabled: boolean
  onChange: (recipeId: string | null) => void
}

function ReviewSlot({
  dayName,
  slot,
  meal,
  recipeId,
  recipes,
  disabled,
  onChange,
}: ReviewSlotProps) {
  const { t } = useI18n()
  const label = <span className="review-slot-label">{t(`slots.${slot}`)}</span>

  if (meal.kind === 'covered' || meal.kind === 'outside') {
    const away =
      meal.kind === 'outside'
        ? undefined
        : meal.context === 'office'
          ? 'office'
          : 'out'
    return (
      <div className="review-slot" data-away={away} data-slot={slot}>
        {label}
        <span className="review-slot-away">
          {away && (
            <Icon
              name={away === 'office' ? 'office' : 'eating-out'}
              size="sm"
            />
          )}
          {t(away ? `planWeek.${away}` : 'meal.unplannedName')}
        </span>
      </div>
    )
  }

  const name =
    meal.kind === 'recipe' ? meal.name : t('planner.aiPreviewNoRecipe')
  const value = (
    <>
      {label}
      <span className="review-slot-name">{name}</span>
    </>
  )
  if (!recipes) {
    return (
      <div className="review-slot" data-slot={slot}>
        {value}
      </div>
    )
  }
  const swapLabel = t('planner.swapSlot', {
    day: dayName,
    slot: t(`slots.${slot}`).toLowerCase(),
  })

  return (
    <div
      className="review-slot"
      data-recipe-id={recipeId ?? ''}
      data-slot={slot}
    >
      <Menu
        header={swapLabel}
        trigger={(props) => (
          <Button
            {...props}
            // The visible recipe leads the name, so speaking it works.
            aria-label={`${name}, ${swapLabel}`}
            className="review-swap"
            disabled={disabled}
            trailingIcon="next"
          >
            {value}
          </Button>
        )}
        wide
      >
        {recipes.map((recipe) => (
          <MenuItem
            checked={recipe.id === recipeId}
            key={recipe.id}
            onSelect={() => onChange(recipe.id)}
          >
            {recipe.name}
          </MenuItem>
        ))}
        <MenuDivider />
        <MenuItem checked={recipeId === null} onSelect={() => onChange(null)}>
          {t('planner.aiPreviewNoRecipe')}
        </MenuItem>
      </Menu>
    </div>
  )
}
