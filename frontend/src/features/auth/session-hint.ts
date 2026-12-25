import { createServerFn } from '@tanstack/react-start'
import { getRequest, setResponseHeader } from '@tanstack/react-start/server'
import { getSessionCookie } from 'better-auth/cookies'
import { analyticsConfig } from '#/shared/analytics/server'

/** Whether the request carries a session cookie, read without the database.
 * Not proof of a session: it only lets the server draw the signed-in header's
 * shape while the client checks, so nothing moves when the check returns. */
export const getSessionHint = createServerFn({ method: 'GET' }).handler(() => {
  // The page is drawn differently for each cookie state.
  setResponseHeader('Vary', 'Cookie')
  const request = getRequest()
  return {
    hasSessionCookie: getSessionCookie(request) !== null,
    analytics: analyticsConfig(request),
  }
})
