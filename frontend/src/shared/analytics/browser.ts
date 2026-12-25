import { browserEvents, readAnalyticsChoice, POSTHOG_EU_HOST } from './events'
import type { BrowserEvent } from './events'
import type { CaptureResult, PostHog } from 'posthog-js'
import type posthogClient from 'posthog-js/no-external'

const persistenceName = 'remi_analytics'
const allowedEvents = new Set<string>([
  ...browserEvents,
  '$pageview',
  '$pageleave',
  '$identify',
])
let sdk: PostHog | undefined
let sdkModule: Promise<{ default: typeof posthogClient }> | undefined
let subject: string | null | undefined
let lastPage: string | undefined

const knownPages = new Set(
  [
    '/',
    '/login',
    '/signup',
    '/forgot-password',
    '/reset-password',
    '/two-factor',
    '/onboarding',
    '/weekly-menu-planner',
    '/household',
    '/auth-complete',
  ].flatMap((page) => [
    page,
    `/es${page === '/' ? '' : page}`,
    `/en${page === '/' ? '' : page}`,
  ]),
)

function cleanPage(pathname: string) {
  const path = pathname.replace(/\/$/, '') || '/'
  if (knownPages.has(path)) return path
  if (/^(?:\/(?:es|en))?\/household\/invitation\/[^/]+$/.test(path))
    return '/household/invitation'
  return '/other'
}

const currentPath = () => cleanPage(window.location.pathname)
const currentUrl = () => `${window.location.origin}${currentPath()}`
const hasConsent = () => readAnalyticsChoice(document.cookie) === 'allow'

// Fail closed for new SDK payloads. The only paths sent are fixed labels. Do
// not spread SDK props or allow person traits, referrers, UTM values, or text.
function sanitize(result: CaptureResult | null): CaptureResult | null {
  if (!result || !hasConsent() || subject === undefined) return null
  const { event, uuid, timestamp, properties } = result
  if (
    !allowedEvents.has(event) ||
    (subject && properties.distinct_id !== subject)
  )
    return null
  return {
    event,
    uuid,
    timestamp,
    properties: {
      token: properties.token, // Public project token, required by PostHog ingest.
      distinct_id: properties.distinct_id,
      $process_person_profile: properties.$process_person_profile,
      $geoip_disable: true,
      $host: window.location.host,
      $session_id: properties.$session_id,
      $pageview_id: properties.$pageview_id,
      $prev_pageview_duration: properties.$prev_pageview_duration,
      $browser: properties.$browser,
      $device_type: properties.$device_type,
      $pathname: currentPath(),
      $current_url: currentUrl(),
      ...(event === '$identify'
        ? { $anon_distinct_id: properties.$anon_distinct_id }
        : {}),
    },
  }
}

export function stopBrowserAnalytics() {
  subject = undefined
  lastPage = undefined
  try {
    if (sdk && !sdk.config.disable_persistence) {
      sdk.set_config({ disable_persistence: true })
      sdk.reset(true)
    }
    // Also remove storage left by an expired preference on a fresh page load.
    for (const storage of [localStorage, sessionStorage]) {
      for (const key of Object.keys(storage)) {
        if (
          key === `ph_${persistenceName}` ||
          key.startsWith(`ph_${persistenceName}_`)
        )
          storage.removeItem(key)
      }
    }
  } catch {
    // Storage restrictions and blockers must not affect Remi.
  }
}

export function resetBrowserIdentity() {
  subject = undefined
  try {
    if (sdk && hasConsent() && sdk.get_property('$user_state') === 'identified')
      sdk.reset(true)
  } catch {
    // Do not interfere with signing out.
  }
}

export async function syncBrowserAnalytics(
  token: string,
  userId: string | null,
  isCurrent: () => boolean,
) {
  if (!hasConsent()) return
  try {
    const { default: posthog } = await (sdkModule ??=
      import('posthog-js/no-external'))
    if (!isCurrent() || !hasConsent()) return
    sdk ??= posthog.init(token, {
      api_host: POSTHOG_EU_HOST,
      persistence: 'localStorage',
      persistence_name: persistenceName,
      cross_subdomain_cookie: false,
      autocapture: false,
      capture_pageview: false,
      capture_pageleave: true,
      capture_performance: false,
      capture_heatmaps: false,
      capture_exceptions: false,
      disable_capture_url_hashes: true,
      disableDeviceModel: true,
      disable_session_recording: true,
      disable_surveys: true,
      disable_product_tours: true,
      disable_conversations: true,
      disable_web_experiments: true,
      disable_external_dependency_loading: true,
      advanced_disable_flags: true,
      advanced_disable_feature_flags: true,
      advanced_disable_toolbar_metrics: true,
      person_profiles: 'identified_only',
      save_campaign_params: false,
      save_referrer: false,
      ip: false,
      debug: false,
      request_batching: false,
      get_current_url: currentUrl,
      before_send: sanitize,
    })
    if (sdk.config.disable_persistence)
      sdk.set_config({ disable_persistence: false })
    if (
      sdk.get_property('$user_state') === 'identified' &&
      sdk.get_distinct_id() !== userId
    )
      sdk.reset(true)
    subject = userId
    if (userId) sdk.identify(userId)
    const pathname = window.location.pathname
    if (lastPage !== pathname) {
      lastPage = pathname
      sdk.capture('$pageview')
    }
  } catch {
    // Best-effort analytics; never break navigation or auth.
  }
}

export function captureBrowserEvent(event: BrowserEvent) {
  try {
    if (sdk && subject !== undefined && hasConsent()) sdk.capture(event)
  } catch {
    // Best-effort UI tracking.
  }
}
