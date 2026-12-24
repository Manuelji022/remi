import { Badge, Card, Icon } from '#/components/primitives'
import type { Day } from '#/features/weekly-menu/constants'
import './day-card.css'
import type { DayContext } from '#/features/weekly-menu/types'
import type { MealSlot } from '#/features/recipes/recipe'
import { useI18n } from '#/shared/i18n'
import { dayHeading, noteTone } from './day-note'
import type { DayTiming, ShownMeal } from '#/features/weekly-menu/week'

interface DayCardProps {
  day: Day
  isWeekend: boolean
  lunch: ShownMeal
  dinner: ShownMeal
  dayContext: DayContext | null
  dayIndex: number
  timing: DayTiming
  weekStart: string
  onEdit?: (slot: MealSlot, trigger: HTMLButtonElement) => void
}

export function DayCard({
  day,
  isWeekend,
  lunch,
  dinner,
  dayContext,
  dayIndex,
  timing,
  weekStart,
  onEdit,
}: DayCardProps) {
  const { t, locale } = useI18n()
  const dayContextLabel = dayContext ? t(`contexts.${dayContext}`) : null
  const { shortName, dateNumber } = dayHeading(weekStart, dayIndex, locale)
  const isToday = timing === 'today'

  return (
    // The article is the straight hit area; only the paper inside tilts.
    <article
      aria-current={isToday ? 'date' : undefined}
      className={`day-card day-card-${timing} ${isWeekend ? 'weekend' : ''}`}
      data-day={dayIndex}
      data-tone={noteTone(dayIndex)}
    >
      <Card className="day-card-paper">
        <div className="day-card-header">
          <h3
            aria-label={`${t(`days.${day}`)} ${dateNumber}`}
            className="day-name"
          >
            {shortName} {dateNumber}
          </h3>
          {isToday && (
            <span className="day-today">{t('planner.dayToday')}</span>
          )}
          {dayContextLabel && <Badge shape="square">{dayContextLabel}</Badge>}
        </div>
        <div className="day-meals">
          <MealSlotDisplay
            day={day}
            meal={lunch}
            slot="lunch"
            timing={timing}
            onEdit={onEdit}
          />
          <MealSlotDisplay
            day={day}
            meal={dinner}
            slot="dinner"
            timing={timing}
            onEdit={onEdit}
          />
        </div>
      </Card>
    </article>
  )
}

interface MealSlotDisplayProps {
  day: Day
  onEdit: DayCardProps['onEdit']
  meal: ShownMeal
  slot: MealSlot
  timing: DayTiming
}

function MealSlotDisplay({
  day,
  meal,
  slot,
  timing,
  onEdit,
}: MealSlotDisplayProps) {
  const { t } = useI18n()
  const home = meal.kind === 'recipe' || meal.kind === 'unplanned'
  const name =
    meal.kind === 'recipe'
      ? meal.name
      : t(home ? 'planner.aiPreviewNoRecipe' : 'meal.unplannedName')
  // Today's dinner is the one lifted slot on the board.
  const tonight = timing === 'today' && slot === 'dinner' && home

  const label = t(tonight ? 'planner.tonight' : `slots.${slot}`)
  const content = (
    <span className="meal-slot-text">
      <span className="meal-label">{label}</span>
      <span className="meal-name">{name}</span>
      {meal.kind === 'outside' ? t('meal.outsideScope') : null}
    </span>
  )
  const props = {
    className: `meal-slot ${home ? '' : 'unplanned'}`,
    'data-empty': meal.kind === 'unplanned' || undefined,
    'data-tonight': tonight || undefined,
    'data-slot': slot,
  }
  if (!home || !onEdit) return <div {...props}>{content}</div>
  const action = t('planner.swapSlot', {
    day: t(`days.${day}`),
    slot: t(`slots.${slot}`).toLowerCase(),
  })
  return (
    <button
      {...props}
      type="button"
      aria-haspopup="dialog"
      aria-label={`${label}, ${name}, ${action}`}
      onClick={(event) => onEdit(slot, event.currentTarget)}
    >
      {content}
      <Icon name={meal.kind === 'recipe' ? 'edit' : 'add'} size="sm" />
    </button>
  )
}
