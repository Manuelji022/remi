import { redirect } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { getRequest, setResponseHeader } from '@tanstack/react-start/server'
import { auth } from '#/features/auth/auth'
import { getLocalizedPath, isLocale } from '#/shared/i18n'

export const privateSessionHeaders = { 'Cache-Control': 'private, no-store' }

const getAuthenticatedUser = createServerFn({ method: 'GET' }).handler(
  async () => {
    setResponseHeader('Cache-Control', privateSessionHeaders['Cache-Control'])
    const session = await auth.api.getSession({
      headers: getRequest().headers,
      query: { disableCookieCache: true },
    })
    // Route context only needs identity; never serialize a session token.
    return session?.user.id
      ? { id: session.user.id, name: session.user.name }
      : null
  },
)

export type AuthenticatedUser = NonNullable<
  Awaited<ReturnType<typeof getAuthenticatedUser>>
>

export async function requireAuthenticatedUser(
  locale: string | undefined,
  /** Passed on to the login page when there is no session. */
  loginSearch?: { invitation: string },
) {
  const user = await getAuthenticatedUser()
  if (!user) {
    throw redirect({
      to: getLocalizedPath(
        '/login',
        locale && isLocale(locale) ? locale : 'en',
      ),
      search: loginSearch,
      replace: true,
    })
  }
  return { authenticatedUser: user }
}
