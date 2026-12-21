import { Fragment } from 'react'
import './ghost-week.css'
import { dayHeading, noteTone } from './day-note'
import { DAYS } from '#/features/weekly-menu/constants'
import { dayTiming } from '#/features/weekly-menu/week'
import { useI18n } from '#/shared/i18n'

/** The outline of a week with nothing in it. A picture only: the text around
 *  it says what it means. `loading` gives it the loaded board's shape and size,
 *  with the past days stacked, so nothing below moves when the week lands.
 *  Without a `weekStart` the day labels are blank; with `today` null no day is
 *  drawn as past or today. */
export function GhostWeek({
  weekStart,
  loading = false,
  today = new Date(),
}: {
  weekStart: string | null
  loading?: boolean
  today?: Date | null
}) {
  const { locale } = useI18n()
  const timings = DAYS.map((_, index) =>
    weekStart && today ? dayTiming(weekStart, index, today) : 'upcoming',
  )
  const pastCount = timings.filter((timing) => timing === 'past').length
  // As on the board: a week that is all past stays open.
  const isStacked = loading && pastCount > 0 && pastCount < DAYS.length

  return (
    <div
      aria-hidden="true"
      className={loading ? 'ghost-week ghost-week-loading' : 'ghost-week'}
      data-past={isStacked ? pastCount : undefined}
      data-stacked={
        isStacked ? (pastCount >= 3 ? 'roomy' : 'compact') : undefined
      }
    >
      {isStacked && <span className="ghost-past" />}
      {DAYS.map((day, index) => {
        if (isStacked && timings[index] === 'past') return null
        const heading = weekStart && dayHeading(weekStart, index, locale)
        return (
          <Fragment key={day}>
            <div
              className="ghost-note"
              data-timing={timings[index]}
              data-tone={noteTone(index)}
            >
              <span className="ghost-day">
                {heading
                  ? `${heading.shortName} ${heading.dateNumber}`
                  : '\u00a0'}
              </span>
              <span className="ghost-slot" />
              <span className="ghost-slot" />
            </div>
            {loading &&
              timings[index] === 'today' &&
              index < DAYS.length - 1 && <span className="ghost-heading" />}
          </Fragment>
        )
      })}
    </div>
  )
}
