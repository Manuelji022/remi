import { Link, useLocation } from '@tanstack/react-router'
import { Icon } from '#/components/primitives'
import { getLocalizedPath, useI18n } from '#/shared/i18n'
import './language-link.css'

/** Switches the interface language by going to the same page in the other one. */
export function LanguageLink() {
  const { locale, t } = useI18n()
  const { pathname } = useLocation()
  const alternateLocale = locale === 'en' ? 'es' : 'en'
  const languageName = t(
    alternateLocale === 'en' ? 'header.languageEn' : 'header.languageEs',
  )

  return (
    <Link
      aria-label={`${t('header.languageLabel')}: ${languageName}`}
      className="language-link"
      hrefLang={alternateLocale}
      to={getLocalizedPath(pathname, alternateLocale)}
    >
      <Icon name="language" size="sm" />
      <span className="language-link-name">{languageName}</span>
    </Link>
  )
}
