export const POSTHOG_EU_HOST = 'https://eu.i.posthog.com'
export const ANALYTICS_CONSENT_COOKIE = 'remi_analytics_v1'
export const ANALYTICS_CONSENT_MAX_AGE = 180 * 24 * 60 * 60
export type AnalyticsChoice = 'allow' | 'decline'

export function readAnalyticsChoice(cookies: string): AnalyticsChoice | null {
  const matches = cookies
    .split(';')
    .map((part) => part.trim())
    .filter((part) => part.startsWith(`${ANALYTICS_CONSENT_COOKIE}=`))
  if (matches.length !== 1) return null
  const value = matches[0].slice(ANALYTICS_CONSENT_COOKIE.length + 1)
  return value === 'allow' || value === 'decline' ? value : null
}

export const browserEvents = [
  'recipe_viewed',
  'recipe_replaced',
  'shopping_list_viewed',
] as const
export type BrowserEvent = (typeof browserEvents)[number]

export type ServerEvent =
  | { event: 'user_signed_up' | 'user_logged_in' }
  | { event: 'plan_generation_started'; properties: { attempt_id: string } }
  | {
      event: 'plan_preview_generated'
      properties: { attempt_id: string; duration_ms: number }
    }
  | {
      event: 'plan_generation_failed'
      properties: {
        attempt_id: string
        duration_ms: number
        error_category: 'stale_week' | 'unexpected'
      }
    }
  | {
      event: 'plan_generated'
      uuid: string
      properties: { recipe_count: number; attempt_id: string }
    }
  | { event: 'plan_updated'; properties: { recipe_count: number } }
