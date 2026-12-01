import { Button, Icon } from '#/components/primitives'
import { useI18n } from '#/shared/i18n'
import { DayNote, DayNoteSlot } from './DayNote'
import './landing-hero.css'

export function LandingHero() {
  const { t } = useI18n()

  return (
    <section
      aria-labelledby="landing-hero-title"
      className="landing-section landing-sheet landing-hero"
    >
      <div className="landing-hero-copy">
        <p className="landing-hero-eyebrow">{t('landing.heroEyebrow')}</p>
        <h1 className="landing-hero-title" id="landing-hero-title">
          {t('landing.heroTitle')}
        </h1>
        <p className="landing-hero-lede">{t('landing.heroCopy')}</p>
        <div className="landing-hero-actions">
          <Button
            className="landing-hero-cta"
            size="lg"
            to="/weekly-menu-planner"
            trailingIcon="forward"
            variant="brand"
          >
            {t('landing.heroCta')}
          </Button>
          <p className="landing-hero-free">
            <Icon name="done" size="sm" />
            {t('landing.heroFree')}
          </p>
        </div>
      </div>

      {/* Decorative: a sample week, not content. */}
      <div aria-hidden="true" className="landing-hero-notes">
        <DayNote
          className="landing-hero-fri"
          title={t('landing.heroNoteFri')}
          tone="lilac"
        >
          <DayNoteSlot
            label={t('slots.dinner')}
            meal={t('landing.heroMealCurry')}
          />
        </DayNote>
        <DayNote
          className="landing-hero-sun"
          title={t('landing.heroNoteSun')}
          tone="butter"
        >
          <DayNoteSlot
            label={t('slots.lunch')}
            meal={t('landing.heroMealPaella')}
          />
          <DayNoteSlot
            label={t('slots.dinner')}
            meal={t('landing.heroMealRemiPicks')}
            open
          />
        </DayNote>
        <DayNote
          className="landing-hero-thu"
          featured
          subtitle={t('planner.dayToday')}
          tape
          title={t('landing.heroNoteThu')}
          tone="tomato"
        >
          <DayNoteSlot
            label={t('planner.tonight')}
            meal={t('landing.heroMealCarbonara')}
          />
        </DayNote>
        <DayNote
          className="landing-hero-sat"
          title={t('landing.heroNoteSat')}
          tone="mint"
        >
          <DayNoteSlot
            label={t('slots.lunch')}
            meal={t('landing.heroMealShakshuka')}
          />
        </DayNote>
      </div>

      <a className="landing-hero-more" href="#how-it-works">
        <span aria-hidden="true" className="landing-hero-more-icon">
          {/* Arrow down: not in the icon set, and only used here. */}
          <svg fill="none" height="18" viewBox="0 0 24 24" width="18">
            <path
              d="M12 5v14M6 13l6 6 6-6"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2.2"
            />
          </svg>
        </span>
        {t('landing.heroHowItWorks')}
      </a>
    </section>
  )
}
