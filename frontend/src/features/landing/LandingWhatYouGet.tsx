import type { CSSProperties, ReactNode } from 'react'
import { Icon } from '#/components/primitives'
import { useI18n } from '#/shared/i18n'
import './landing-what-you-get.css'

/* Paper's drawings for the three glyphs the icon set does not have. They take
   the `icon` class, so size and stroke match <Icon>. */
function Glyph({ children }: { children: ReactNode }) {
  return (
    <svg
      aria-hidden="true"
      className="icon"
      data-size="lg"
      fill="none"
      focusable="false"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      viewBox="0 0 24 24"
    >
      {children}
    </svg>
  )
}

const FEATURES = [
  {
    key: 'Menu',
    tone: 'tomato',
    icon: <Icon name="week" size="lg" />,
  },
  {
    key: 'List',
    tone: 'mint',
    icon: <Icon name="shopping-list" size="lg" />,
  },
  {
    key: 'Swap',
    tone: 'lilac',
    icon: (
      <Glyph>
        <path d="M4 9h13l-3.5-3.5M20 15H7l3.5 3.5" />
      </Glyph>
    ),
  },
  {
    key: 'Schedule',
    tone: 'butter',
    icon: (
      <Glyph>
        <path d="M4 7h9M17 7h3M4 17h3M11 17h9" />
        <circle cx="15" cy="7" r="2.2" />
        <circle cx="9" cy="17" r="2.2" />
      </Glyph>
    ),
  },
  {
    key: 'Devices',
    tone: 'gray',
    icon: (
      <Glyph>
        <rect x="7" y="3" width="10" height="18" rx="2.5" />
        <path d="M11 18h2" />
      </Glyph>
    ),
  },
] as const

export function LandingWhatYouGet() {
  const { t } = useI18n()

  return (
    <section
      aria-labelledby="landing-features-title"
      className="landing-section landing-sheet landing-features"
      id="what-you-get"
    >
      <div className="landing-features-intro">
        <p className="landing-features-eyebrow">
          {t('landing.featuresEyebrow')}
        </p>
        <h2 className="landing-features-title" id="landing-features-title">
          {t('landing.featuresTitle')}
        </h2>
        <p className="landing-features-lede">{t('landing.featuresLede')}</p>
      </div>

      <ul className="landing-features-list" data-reveal>
        {FEATURES.map(({ key, tone, icon }, index) => (
          <li
            className="landing-features-row"
            key={key}
            style={{ '--i': index } as CSSProperties}
          >
            <span className="landing-features-tile" data-tone={tone}>
              {icon}
            </span>
            <div className="landing-features-text">
              <h3 className="landing-features-name">
                {t(`landing.features${key}Title`)}
              </h3>
              <p className="landing-features-body">
                {t(`landing.features${key}Body`)}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
