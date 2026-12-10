import './header.css'
import { EmailLanguageMenuGroup } from './EmailLanguageMenuGroup'
import { LanguageLink } from './LanguageLink'
import { useRenderedLocation } from './use-rendered-location'
import { useRouterState } from '@tanstack/react-router'
import { Button, Menu, MenuDivider, MenuItem } from '#/components/primitives'
import { LocalizedLink, getLocaleFromPathname, useI18n } from '#/shared/i18n'
import { authClient } from '#/features/auth/auth-client'
import { useSignOut } from '#/features/auth/use-sign-out'
import { hasAuthLayout } from '#/features/auth/auth-layout-paths'
import { isOnboardingPath } from '#/features/onboarding/onboarding-path'
import { isLandingPath } from '#/features/landing/landing-path'

const landingSections = [
  { href: '#how-it-works', label: 'landing.navHowItWorks' },
  { href: '#what-you-get', label: 'landing.navWhatYouGet' },
  { href: '#faq', label: 'landing.navFaq' },
] as const

export function Header() {
  const { t } = useI18n()
  // Switching early would move the old page, and repoint its links, while the
  // new one is still loading.
  const { pathname, searchStr } = useRenderedLocation()
  const requiresSignIn = useRouterState({
    select: (s) =>
      s.matches.some(
        (m) =>
          typeof m.context === 'object' && 'authenticatedUser' in m.context,
      ),
  })
  const { data: session, isPending: isSessionPending } = authClient.useSession()
  const signOut = useSignOut()

  if (hasAuthLayout(pathname) || isOnboardingPath(pathname)) return null

  const isLanding = isLandingPath(pathname)
  const locale = getLocaleFromPathname(pathname)

  return (
    <header className="site-header" data-landing={isLanding || undefined}>
      <div className="header-inner">
        <LocalizedLink
          aria-label={t('nav.home')}
          className="header-logo"
          locale={locale}
          to="/"
          translate="no"
        >
          remi
        </LocalizedLink>
        {isLanding ? (
          <nav
            aria-label={t('landing.navSections')}
            className="header-sections"
          >
            {landingSections.map(({ href, label }) => (
              // A bare hash would resolve against the pending address.
              <a
                className="header-section-link"
                href={`${pathname}${searchStr}${href}`}
                key={href}
              >
                {t(label)}
              </a>
            ))}
          </nav>
        ) : null}
        <div
          aria-busy={isSessionPending}
          className="header-auth"
          data-pending={
            isSessionPending && requiresSignIn ? 'avatar' : undefined
          }
        >
          <LanguageLink />
          {isSessionPending ? null : session ? (
            <Menu
              identity={{
                name: session.user.name,
                detail: session.user.email,
              }}
              label={t('nav.account')}
              trigger={(props) => (
                <button
                  {...props}
                  aria-label={t('nav.accountNamed', {
                    name: session.user.name,
                  })}
                  className="header-avatar"
                  type="button"
                >
                  <span aria-hidden="true" className="header-avatar-face">
                    {Array.from(session.user.name.trim())[0]?.toUpperCase()}
                  </span>
                </button>
              )}
              wide
            >
              <EmailLanguageMenuGroup
                preferredLocale={session.user.preferredLocale}
              />
              <MenuDivider />
              <MenuItem icon="log-out" onSelect={() => void signOut()}>
                {t('auth.logout')}
              </MenuItem>
            </Menu>
          ) : isLanding ? (
            <Button
              className="header-login"
              locale={locale}
              nav
              to="/login"
              variant="ghost"
            >
              {t('landing.navLogin')}
            </Button>
          ) : (
            <>
              <Button
                className="header-login"
                locale={locale}
                nav
                to="/login"
                variant="ghost"
              >
                {t('auth.login')}
              </Button>
              <Button
                className="header-signup"
                locale={locale}
                nav
                to="/signup"
              >
                {t('auth.signup')}
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  )
}
