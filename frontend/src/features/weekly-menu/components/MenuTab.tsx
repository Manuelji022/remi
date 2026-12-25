import { Fragment, useId, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { DayCard } from './DayCard'
import { MealEditor } from './MealEditor'
import type { MealSelection } from './MealEditor'
import type { Recipe } from '#/features/recipes/recipe'
import { GhostWeek } from './GhostWeek'
import { PastDaysToggle } from './PastDaysToggle'
import { EmptyState } from '#/components/primitives'
import { DAYS, isWeekend } from '#/features/weekly-menu/constants'
import { dayTiming, showMenuDay } from '#/features/weekly-menu/week'
import type { CalendarWeekMenu, MealEdit } from '#/features/weekly-menu/week'
import { useI18n } from '#/shared/i18n'

interface MenuTabProps {
  isGenerating: boolean
  menu: CalendarWeekMenu | null
  /** What the empty week needs: its dates and the way to set its schedule. */
  emptyWeek?: {
    weekStart: string
  }
  recipeNames: Record<string, string>
  recipes: readonly Recipe[]
  isWriting: boolean
  onEditMeal: (edit: MealEdit) => Promise<boolean>
  stackPastDays?: boolean
}

export function MenuTab({
  isGenerating,
  menu,
  emptyWeek,
  recipeNames,
  recipes,
  isWriting,
  onEditMeal,
  stackPastDays = false,
}: MenuTabProps) {
  const { t } = useI18n()
  const dayId = useId()
  const [selection, setSelection] = useState<MealSelection | null>(null)
  // The week whose past days are open, so other weeks start stacked.
  const [openPastWeek, setOpenPastWeek] = useState<string | null>(null)
  const latestTransition = useRef<ViewTransition>(undefined)
  if (isGenerating) {
    return (
      <EmptyState
        icon="let-remi-choose"
        title={t('planner.buildingTitle')}
        role="status"
        aria-live="polite"
      >
        <p>{t('planner.buildingBody')}</p>
      </EmptyState>
    )
  }

  if (!menu) {
    return (
      <>
        {emptyWeek && <GhostWeek weekStart={emptyWeek.weekStart} />}
        <EmptyState icon="let-remi-choose" title={t('planner.emptyTitle')}>
          <p>{t('planner.emptyBody')}</p>
        </EmptyState>
      </>
    )
  }

  const now = new Date()
  const timings = DAYS.map((_, index) => dayTiming(menu.weekStart, index, now))
  const pastCount = timings.filter((timing) => timing === 'past').length
  // A week that is all past stays open: stacking it would empty the board.
  const canStack = stackPastDays && pastCount > 0 && pastCount < DAYS.length
  const isPastOpen = openPastWeek === menu.weekStart
  const isStacked = canStack && !isPastOpen

  // The stack opens into the past notes and closes back into one (reduced
  // motion crossfades instead). Paper: Week, stationery / Board.
  const togglePastDays = () => {
    const next = isPastOpen ? null : menu.weekStart
    if (typeof document.startViewTransition !== 'function') {
      setOpenPastWeek(next)
      return
    }
    const root = document.documentElement
    root.dataset.pastDaysTransition = ''
    const transition = document.startViewTransition(() =>
      flushSync(() => setOpenPastWeek(next)),
    )
    latestTransition.current = transition
    // A second toggle skips the first one, which then finishes early: only
    // the latest may take the attribute away.
    void transition.finished.finally(() => {
      if (latestTransition.current === transition)
        delete root.dataset.pastDaysTransition
    })
  }

  return (
    <div className="planner-menu-tab">
      <div
        className="planner-day-grid"
        // The CSS picks the row shapes from the number of days in the stack.
        data-past={isStacked ? pastCount : undefined}
        // With four notes or fewer to show, the stacked board has room.
        data-stacked={
          isStacked ? (pastCount >= 3 ? 'roomy' : 'compact') : undefined
        }
      >
        {canStack && (
          <PastDaysToggle
            controls={DAYS.slice(0, pastCount)
              .map((_, index) => `${dayId}-${index}`)
              .join(' ')}
            count={pastCount}
            isOpen={isPastOpen}
            onToggle={togglePastDays}
            weekStart={menu.weekStart}
          />
        )}
        {DAYS.map((day, index) => {
          const plan = menu.days[day]
          const shown = showMenuDay(plan, recipeNames)
          return (
            <Fragment key={day}>
              <div
                className={`delay-${index + 1}`}
                hidden={isStacked && timings[index] === 'past'}
                id={`${dayId}-${index}`}
                // Named so each note moves to its new place when the stack
                // opens; the closed stack takes Monday's name in past-days.css.
                style={
                  canStack
                    ? {
                        viewTransitionName: `planner-day-${index}`,
                        viewTransitionClass:
                          timings[index] === 'past' ? 'past-note' : undefined,
                      }
                    : undefined
                }
              >
                <DayCard
                  day={day}
                  dayContext={shown.context}
                  dayIndex={index}
                  dinner={shown.dinner}
                  isWeekend={isWeekend(day)}
                  lunch={shown.lunch}
                  onEdit={
                    pastCount === DAYS.length
                      ? undefined
                      : (slot, trigger) => {
                          if (!isWriting) setSelection({ day, slot, trigger })
                        }
                  }
                  timing={timings[index]}
                  weekStart={menu.weekStart}
                />
              </div>
              {timings[index] === 'today' && index < DAYS.length - 1 && (
                <h2 className="planner-rest-heading">
                  {t('planner.restOfWeek')}
                </h2>
              )}
            </Fragment>
          )
        })}
      </div>
      {selection && (
        <MealEditor
          selection={selection}
          days={isStacked ? DAYS.slice(pastCount) : DAYS}
          menu={menu}
          recipeNames={recipeNames}
          recipes={recipes}
          isWriting={isWriting}
          onSave={onEditMeal}
          onDismiss={() => setSelection(null)}
        />
      )}
    </div>
  )
}
