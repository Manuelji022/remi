import { LanguageLink } from './LanguageLink'
import { useRenderedLocation } from './use-rendered-location'
import { LocalizedLink, getLocaleFromPathname, useI18n } from '#/shared/i18n'
import { isLandingPath } from '#/features/landing/landing-path'
import { landingSections } from '#/features/landing/landing-sections'
import { isOnboardingPath } from '#/features/onboarding/onboarding-path'
import './footer.css'

/** One footer on every page but onboarding: a white bar with the wordmark,
 *  the landing's sections and the language, and the legal line under it. */
export function Footer() {
  const { t } = useI18n()
  const { pathname, searchStr } = useRenderedLocation()

  if (isOnboardingPath(pathname)) return null

  const isLanding = isLandingPath(pathname)
  const locale = getLocaleFromPathname(pathname)

  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <div className="footer-bar">
          <LocalizedLink
            aria-label={t('nav.home')}
            className="footer-logo"
            locale={locale}
            to="/"
            translate="no"
          >
            remi
          </LocalizedLink>
          <nav aria-label={t('footer.navLabel')} className="footer-sections">
            {landingSections.map(({ hash, label }) =>
              isLanding ? (
                // A bare hash would resolve against the pending address.
                <a
                  className="footer-section-link"
                  href={`${pathname}${searchStr}#${hash}`}
                  key={hash}
                >
                  {t(label)}
                </a>
              ) : (
                <LocalizedLink
                  className="footer-section-link"
                  hash={hash}
                  key={hash}
                  locale={locale}
                  to="/"
                >
                  {t(label)}
                </LocalizedLink>
              ),
            )}
          </nav>
          <LanguageLink />
        </div>
        <p className="footer-legal">
          {t('footer.legal', { year: new Date().getFullYear() })}
        </p>
      </div>
    </footer>
  )
}
