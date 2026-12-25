import { Link } from '@tanstack/react-router'
import { Icon } from '#/components/primitives'
import { getLocaleFromPathname, getLocalizedPath, useI18n } from '#/shared/i18n'
import { useRenderedLocation } from './use-rendered-location'
import './language-link.css'

/** Switches the interface language by going to the same page in the other one. */
export function LanguageLink() {
  const { t } = useI18n()
  const { pathname, search } = useRenderedLocation()
  const alternateLocale = getLocaleFromPathname(pathname) === 'en' ? 'es' : 'en'
  const languageName = t(
    alternateLocale === 'en' ? 'header.languageEn' : 'header.languageEs',
  )

  return (
    <Link
      aria-label={`${t('header.languageLabel')}: ${languageName}`}
      className="language-link"
      hrefLang={alternateLocale}
      // Params such as the password reset token belong to the page, not to one language.
      search={search}
      to={getLocalizedPath(pathname, alternateLocale)}
    >
      <Icon name="language" size="sm" />
      <span className="language-link-name">{languageName}</span>
    </Link>
  )
}
