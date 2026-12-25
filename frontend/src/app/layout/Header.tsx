import './header.css'
import { HeaderAuth } from './HeaderAuth'
import { useRenderedLocation } from './use-rendered-location'
import { LocalizedLink, getLocaleFromPathname, useI18n } from '#/shared/i18n'
import { hasAuthLayout } from '#/features/auth/auth-layout-paths'
import { isOnboardingPath } from '#/features/onboarding/onboarding-path'
import { isLandingPath } from '#/features/landing/landing-path'
import { landingSections } from '#/features/landing/landing-sections'

export function Header() {
  const { t } = useI18n()
  // Switching early would move the old page, and repoint its links, while the
  // new one is still loading.
  const { pathname, searchStr } = useRenderedLocation()

  if (hasAuthLayout(pathname) || isOnboardingPath(pathname)) return null

  const isLanding = isLandingPath(pathname)
  const locale = getLocaleFromPathname(pathname)

  return (
    <header className="site-header" data-landing={isLanding || undefined}>
      <div className="header-inner">
        <LocalizedLink
          aria-label={t('nav.home')}
          className="header-logo wordmark"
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
            {landingSections.map(({ hash, label }) => (
              // A bare hash would resolve against the pending address.
              <a
                className="section-link"
                href={`${pathname}${searchStr}#${hash}`}
                key={hash}
              >
                {t(label)}
              </a>
            ))}
          </nav>
        ) : null}
        <HeaderAuth isLanding={isLanding} locale={locale} pathname={pathname} />
      </div>
    </header>
  )
}
