import { Icon } from '#/components/primitives'
import { useI18n } from '#/shared/i18n'
import './landing-faq.css'

// Each answer states what the app does today; check it when that changes.
const ITEMS = [
  { question: 'landing.faqCostQuestion', answer: 'landing.faqCostAnswer' },
  { question: 'landing.faqAwayQuestion', answer: 'landing.faqAwayAnswer' },
  { question: 'landing.faqSharedQuestion', answer: 'landing.faqSharedAnswer' },
  {
    question: 'landing.faqRecipesQuestion',
    answer: 'landing.faqRecipesAnswer',
  },
] as const

export function LandingFaq() {
  const { t } = useI18n()

  return (
    <section
      aria-labelledby="landing-faq-title"
      className="landing-section landing-faq"
      id="faq"
    >
      <div className="landing-faq-intro">
        <p className="landing-faq-eyebrow">{t('landing.faqEyebrow')}</p>
        <h2 className="landing-faq-title" id="landing-faq-title">
          {t('landing.faqTitle')}
        </h2>
      </div>
      <div className="landing-faq-list">
        {ITEMS.map(({ question, answer }, index) => (
          <details
            className="landing-faq-item"
            key={question}
            open={index === 0}
          >
            <summary className="landing-faq-question">
              {t(question)}
              <Icon className="landing-faq-plus" name="add" />
              <Icon className="landing-faq-minus" name="partly-done" />
            </summary>
            <p className="landing-faq-answer">{t(answer)}</p>
          </details>
        ))}
      </div>
    </section>
  )
}
