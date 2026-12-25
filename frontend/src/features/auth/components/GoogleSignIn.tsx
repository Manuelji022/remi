import { useEffect, useState } from 'react'
import { Banner, Button, Divider } from '#/components/primitives'
import { getLocalizedPath, useI18n } from '#/shared/i18n'
import { authClient } from '#/features/auth/auth-client'
import { readPendingInvitationPath } from '#/features/household/pending-invitation'

export function GoogleSignIn({
  page,
  callbackError,
  disabled,
}: {
  page: '/login' | '/signup'
  callbackError?: string
  disabled: boolean
}) {
  const { locale, t } = useI18n()
  const [isStarting, setIsStarting] = useState(false)
  const [startFailed, setStartFailed] = useState(false)

  // Back from Google can restore this page as it was left: still connecting.
  useEffect(() => {
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) setIsStarting(false)
    }
    window.addEventListener('pageshow', onPageShow)
    return () => window.removeEventListener('pageshow', onPageShow)
  }, [])

  async function handleClick() {
    setStartFailed(false)
    setIsStarting(true)
    try {
      const { data } = await authClient.signIn.social({
        provider: 'google',
        callbackURL: getLocalizedPath(
          readPendingInvitationPath() ?? '/auth-complete',
          locale,
        ),
        errorCallbackURL: getLocalizedPath(page, locale),
      })
      if (data?.redirect && data.url) return
    } catch {
      // Keep password sign-in available if starting OAuth fails.
    }
    setStartFailed(true)
    setIsStarting(false)
  }

  return (
    <div className="auth-fields auth-google">
      {startFailed || callbackError ? (
        <Banner announce className="auth-banner" tone="error">
          {t(
            !startFailed && callbackError === 'account_not_linked'
              ? 'auth.googleLinkError'
              : 'auth.googleError',
          )}
        </Banner>
      ) : null}
      <Button
        block
        disabled={disabled || isStarting}
        onClick={handleClick}
        size="lg"
        type="button"
      >
        <svg aria-hidden="true" height="18" viewBox="0 0 48 48" width="18">
          <path
            fill="#EA4335"
            d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
          />
          <path
            fill="#4285F4"
            d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.22 5.48-4.73 7.18l7.73 6C44.45 38.03 46.98 31.87 46.98 24.55z"
          />
          <path
            fill="#FBBC05"
            d="M10.53 28.59a14.41 14.41 0 0 1 0-9.18l-7.98-6.19a24.05 24.05 0 0 0 0 21.56l7.98-6.19z"
          />
          <path
            fill="#34A853"
            d="M24 48c6.48 0 11.93-2.13 15.94-5.8l-7.73-6c-2.15 1.45-4.93 2.3-8.21 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
          />
        </svg>
        <span>
          {t(isStarting ? 'auth.googleConnecting' : 'auth.googleContinue')}
        </span>
      </Button>
      <Divider label={t('auth.methodSeparator')} />
    </div>
  )
}
