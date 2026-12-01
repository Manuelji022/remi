import { useI18n } from '#/shared/i18n'
import './landing-tagline.css'

export function LandingTagline() {
  const { t } = useI18n()
  const dot = (
    <span aria-hidden="true" className="landing-tagline-dot">
      ·
    </span>
  )

  return (
    <section className="landing-section landing-tagline">
      <p className="landing-tagline-caption">{t('landing.taglineCaption')}</p>
      <p className="landing-tagline-verbs">
        <span>{t('landing.taglinePlan')}</span> {dot}{' '}
        <span>{t('landing.taglineCook')}</span> {dot}{' '}
        <span className="landing-tagline-pop">{t('landing.taglineEnjoy')}</span>
      </p>
    </section>
  )
}
