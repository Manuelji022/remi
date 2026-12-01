import { useI18n } from '#/shared/i18n'
import './landing-statement.css'

export function LandingStatement() {
  const { t } = useI18n()

  return (
    <section className="landing-section landing-statement">
      <p className="landing-statement-line">
        {t('landing.statementLead')}{' '}
        <span className="landing-statement-pop">
          {t('landing.statementPop')}
        </span>
      </p>
      <p className="landing-statement-copy">{t('landing.statementCopy')}</p>
    </section>
  )
}
