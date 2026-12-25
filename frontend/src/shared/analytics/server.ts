import '@tanstack/react-start/server-only'

import { createHash } from 'node:crypto'
import { PostHog } from 'posthog-node'
import { POSTHOG_EU_HOST, readAnalyticsChoice } from './events'
import type { ServerEvent } from './events'

// Nitro loads its shutdown plugin and the TanStack SSR handlers in separate bundles.
const runtime = globalThis as typeof globalThis & { remiPostHog?: PostHog }

export function analyticsConfig(request: Request) {
  const token = process.env.POSTHOG_PROJECT_TOKEN?.trim()
  const policyUrl = process.env.POSTHOG_PRIVACY_POLICY_URL?.trim()
  const appOrigin = process.env.POSTHOG_APP_ORIGIN
  const url = URL.parse(request.url)
  // Nitro's Node preset sees HTTP behind a TLS-terminating reverse proxy.
  // Only accept its scheme hint for the same Host, not a forwarded host.
  const origin =
    url?.protocol === 'http:' &&
    request.headers.get('x-forwarded-proto') === 'https'
      ? `https://${url.host}`
      : url?.origin
  if (
    process.env.NODE_ENV !== 'production' ||
    !token?.startsWith('phc_') ||
    !policyUrl ||
    URL.parse(policyUrl)?.protocol !== 'https:' ||
    !appOrigin ||
    origin !== appOrigin
  )
    return null
  return { token, policyUrl }
}

export function hasServerAnalyticsConsent(request: Request) {
  return (
    readAnalyticsChoice(request.headers.get('cookie') ?? '') === 'allow' &&
    Boolean(analyticsConfig(request))
  )
}

// A stable event UUID lets PostHog deduplicate repeated delivery without
// exposing auth session IDs (or using them as PostHog session IDs).
export function analyticsEventId(event: string, id: string) {
  const hex = createHash('sha256').update(`${event}:${id}`).digest('hex')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-8${hex.slice(17, 20)}-${hex.slice(20, 32)}`
}

export function captureServerEvent(
  request:
    (Request & { waitUntil?: (promise: Promise<unknown>) => void }) | undefined,
  distinctId: string,
  event: ServerEvent,
  uuid?: string,
) {
  try {
    if (
      !request ||
      readAnalyticsChoice(request.headers.get('cookie') ?? '') !== 'allow'
    )
      return
    const token = analyticsConfig(request)?.token
    if (!token) return
    const client = (runtime.remiPostHog ??= new PostHog(token, {
      host: POSTHOG_EU_HOST,
      disableGeoip: true,
      captureTracingHeaders: false,
      flushAt: 20,
      flushInterval: 1000,
      maxQueueSize: 500,
      requestTimeout: 2000,
      captureMaxRetries: 2,
    }))
    client.capture({ distinctId, ...event, ...(uuid ? { uuid } : {}) })
    if (request.waitUntil)
      request.waitUntil(client.flush().catch(() => undefined))
  } catch {
    // Analytics is never part of the business operation's success criteria.
  }
}

export async function shutdownAnalytics() {
  await runtime.remiPostHog?.shutdown(2500).catch(() => undefined)
}
