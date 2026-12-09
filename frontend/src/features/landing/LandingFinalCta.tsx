import { Button } from '#/components/primitives'
import { LocalizedLink, useI18n } from '#/shared/i18n'
import './landing-final-cta.css'

export function LandingFinalCta() {
  const { t } = useI18n()

  return (
    <section
      aria-labelledby="landing-cta-title"
      className="landing-section landing-cta"
    >
      <div className="landing-cta-note" data-reveal>
        <div className="landing-cta-copy">
          <h2 className="landing-cta-title" id="landing-cta-title">
            {t('landing.ctaTitle')}
          </h2>
          <p className="landing-cta-line">{t('landing.ctaLine')}</p>
        </div>
        <div className="landing-cta-actions">
          <Button
            className="landing-cta-start"
            size="lg"
            to="/weekly-menu-planner"
            trailingIcon="forward"
            variant="brand"
          >
            {t('landing.ctaStart')}
          </Button>
          <LocalizedLink className="landing-cta-login" to="/login">
            {t('landing.ctaLogin')}
          </LocalizedLink>
        </div>
        <span
          aria-hidden="true"
          className="day-note-tape landing-cta-tape-start"
        />
        <span
          aria-hidden="true"
          className="day-note-tape landing-cta-tape-end"
        />
      </div>
    </section>
  )
}
