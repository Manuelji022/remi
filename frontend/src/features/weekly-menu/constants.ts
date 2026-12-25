export const DAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
] as const

export type Day = (typeof DAYS)[number]

const WEEKEND_DAYS: readonly Day[] = ['Saturday', 'Sunday']

export function isWeekend(day: Day): boolean {
  return WEEKEND_DAYS.includes(day)
}
