import type { ReactNode } from 'react'

export type DayNoteTone = 'tomato' | 'lilac' | 'butter' | 'mint'

interface DayNoteProps {
  tone: DayNoteTone
  title: ReactNode
  /** Small line under the title, such as "Today". */
  subtitle?: ReactNode
  /** The today note: bigger title, lifted, display-font meal. */
  featured?: boolean
  /** A strip of butter washi tape across the top edge. */
  tape?: boolean
  /** Position and tilt come from the section's CSS. */
  className?: string
  children?: ReactNode
}

/**
 * A static day note for the marketing page, in the planner's stationery look.
 * The planner's `DayCard` is bound to live menu data and edit menus, so the
 * landing draws its own. Purely visual: hide the cluster with `aria-hidden`.
 */
export function DayNote({
  tone,
  title,
  subtitle,
  featured = false,
  tape = false,
  className,
  children,
}: DayNoteProps) {
  return (
    <div
      className={className ? `day-note ${className}` : 'day-note'}
      data-featured={featured || undefined}
      data-tone={tone}
    >
      <div className="day-note-head">
        <p className="day-note-title">{title}</p>
        {subtitle && <p className="day-note-subtitle">{subtitle}</p>}
      </div>
      {children}
      {tape && <span className="day-note-tape" />}
    </div>
  )
}

interface DayNoteSlotProps {
  label: ReactNode
  meal: ReactNode
  /** A dashed, open slot: the meal is still Remi's to pick. */
  open?: boolean
}

export function DayNoteSlot({ label, meal, open = false }: DayNoteSlotProps) {
  return (
    <div className="day-note-slot" data-open={open || undefined}>
      <p className="day-note-slot-label">{label}</p>
      <p className="day-note-slot-meal">{meal}</p>
    </div>
  )
}
