import { useMatch, useNavigate, useRouter } from '@tanstack/react-router'
import { useCallback, useEffect, useState, useSyncExternalStore } from 'react'
import type { ReactNode } from 'react'
import { Button, EmptyState } from '#/components/primitives'
import { authClient } from '#/features/auth/auth-client'
import type { AuthenticatedUser } from '#/features/auth/require-authenticated-user'
import { getLocalizedPath, useI18n } from '#/shared/i18n'

const getServerExpired = () => false

// The clock is an external store: its snapshot changes at the session deadline,
// including when no further auth response arrives. Long deadlines are re-armed.
function useSessionExpired(expiresAt: number | undefined) {
  const subscribe = useCallback(
    (notify: () => void) => {
      if (expiresAt === undefined) return () => {}
      let timer: ReturnType<typeof setTimeout>
      const check = () => {
        const remaining = expiresAt - Date.now()
        if (remaining <= 0) {
          notify()
          return
        }
        timer = setTimeout(check, Math.min(remaining, 2_147_483_647))
      }
      check()
      return () => clearTimeout(timer)
    },
    [expiresAt],
  )
  const getExpired = useCallback(
    () => expiresAt !== undefined && expiresAt <= Date.now(),
    [expiresAt],
  )
  return useSyncExternalStore(subscribe, getExpired, getServerExpired)
}

/** The route checks the server before entry; this boundary also hides mounted
 * content when the live session is lost, expires, or belongs to another user. */
export function AuthenticatedSession({
  user,
  children,
  pending = null,
}: {
  user: AuthenticatedUser
  children: ReactNode
  /** Holds the page's space while the session is being checked. It is shown
   *  before the user is verified, so it must never contain user data. */
  pending?: ReactNode
}) {
  const {
    data: session,
    error,
    isPending,
    isRefetching,
    refetch,
  } = authClient.useSession()
  const [hasChecked, setHasChecked] = useState(false)
  const [validatedUserId, setValidatedUserId] = useState<string | null>(null)
  const navigate = useNavigate()
  const router = useRouter()
  const routePath = useMatch({
    strict: false,
    select: (match) => match.pathname,
  })
  const { locale, t } = useI18n()
  const loginPath = getLocalizedPath('/login', locale)

  useEffect(() => {
    let cancelled = false
    // Force a fresh read on mount, including back navigation and the brief
    // interval after OTP when the client store can still contain null.
    void refetch({ query: { disableCookieCache: true } }).then(() => {
      if (!cancelled) setHasChecked(true)
    })
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) void refetch({ query: { disableCookieCache: true } })
    }
    window.addEventListener('pageshow', onPageShow)
    return () => {
      cancelled = true
      window.removeEventListener('pageshow', onPageShow)
    }
  }, [refetch])

  const matchesUser = session?.user.id === user.id
  const isExpired = useSessionExpired(
    hasChecked && matchesUser ? session.session.expiresAt.getTime() : undefined,
  )
  const isUnauthorized = error?.status === 401 || error?.status === 403
  const hasTransientError = Boolean(
    error &&
    (!error.status ||
      error.status >= 500 ||
      error.status === 408 ||
      error.status === 429),
  )
  const hasValidated = validatedUserId === user.id
  const hasLostSession =
    isUnauthorized ||
    Boolean(session && !matchesUser) ||
    (!isPending && !isRefetching && !error && !matchesUser)

  useEffect(() => {
    if (
      hasChecked &&
      !isPending &&
      !isRefetching &&
      !error &&
      matchesUser &&
      !isExpired
    ) {
      // A transient failure may retain this proof only for the same live,
      // unexpired identity; an initial failed check never creates it.
      setValidatedUserId(user.id)
    }
  }, [
    hasChecked,
    isPending,
    isRefetching,
    error,
    matchesUser,
    isExpired,
    user.id,
  ])

  useEffect(() => {
    // A logout or another navigation may already be leaving this route. Do
    // not let the old mounted boundary override that destination.
    if (
      router.latestLocation.pathname === routePath &&
      (isExpired ||
        (hasChecked && !isPending && !isRefetching && hasLostSession))
    ) {
      void navigate({ to: loginPath, replace: true })
    }
  }, [
    hasChecked,
    isPending,
    isRefetching,
    hasLostSession,
    isExpired,
    navigate,
    loginPath,
    router,
    routePath,
  ])

  if (isExpired || hasLostSession) return null
  if (error && (!hasTransientError || !hasValidated)) {
    return (
      <main id="main">
        <EmptyState
          variant="page"
          headingLevel={1}
          title={t('error.title')}
          role="alert"
          action={
            <Button
              variant="brand"
              size="lg"
              onClick={() =>
                void refetch({ query: { disableCookieCache: true } })
              }
            >
              {t('error.retry')}
            </Button>
          }
        >
          <p>{t('error.body')}</p>
        </EmptyState>
      </main>
    )
  }
  if (!hasChecked || isPending || !matchesUser || !hasValidated) return pending
  return children
}
