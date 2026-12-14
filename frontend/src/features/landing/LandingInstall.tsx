import { useState } from 'react'
import type { ReactNode } from 'react'
import { Button, Icon, SegmentedControl } from '#/components/primitives'
import { useI18n } from '#/shared/i18n'
import type { MessageKey } from '#/shared/i18n/messages'
import {
  promptInstall,
  useCanPromptInstall,
  useDetectedPlatform,
  useIsInstalled,
} from './install-prompt'
import type { InstallPlatform } from './install-prompt'
import './landing-install.css'

/* Drawings of the buttons each step asks for, so people can match them to
   their screen. Lucide's shapes; the icon set does not carry them. */
function Glyph({ children }: { children: ReactNode }) {
  return (
    <svg
      aria-hidden="true"
      className="icon"
      data-size="md"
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

const COMPASS = (
  <Glyph>
    <circle cx="12" cy="12" r="10" />
    <path d="m16.24 7.76-1.8 5.4a2 2 0 0 1-1.28 1.28l-5.4 1.8 1.8-5.4a2 2 0 0 1 1.28-1.28z" />
  </Glyph>
)
const SHARE = (
  <Glyph>
    <path d="M12 2v13M16 6l-4-4-4 4" />
    <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />
  </Glyph>
)
const ADD_SQUARE = (
  <Glyph>
    <rect x="3" y="3" width="18" height="18" rx="2" />
    <path d="M8 12h8M12 8v8" />
  </Glyph>
)
const GLOBE = <Icon name="language" />
const MENU_DOTS = (
  <Glyph>
    <circle cx="12" cy="5" r="1" />
    <circle cx="12" cy="12" r="1" />
    <circle cx="12" cy="19" r="1" />
  </Glyph>
)
const INSTALL_SCREEN = (
  <Glyph>
    <rect x="2" y="3" width="20" height="14" rx="2" />
    <path d="M12 7v6M15 10l-3 3-3-3M12 17v4M8 21h8" />
  </Glyph>
)
const DONE = <Icon name="done" />

/** Each platform's label key is also the prefix of its step keys. */
const PLATFORMS = {
  iphone: {
    label: 'landing.installIphone',
    steps: [COMPASS, SHARE, ADD_SQUARE, DONE],
  },
  android: {
    label: 'landing.installAndroid',
    steps: [GLOBE, MENU_DOTS, ADD_SQUARE, DONE],
  },
  computer: {
    label: 'landing.installComputer',
    steps: [GLOBE, INSTALL_SCREEN, DONE],
  },
} as const satisfies Record<
  InstallPlatform,
  { label: MessageKey; steps: ReadonlyArray<ReactNode> }
>

const PLATFORM_KEYS = Object.keys(PLATFORMS) as Array<InstallPlatform>

export function LandingInstall() {
  const { t } = useI18n()
  const detected = useDetectedPlatform()
  const [chosen, setChosen] = useState<InstallPlatform | null>(null)
  // Server and no-JS draw the iPhone steps: most visitors are on a phone.
  const platform = chosen ?? detected ?? 'iphone'
  const canPrompt = useCanPromptInstall()
  const installed = useIsInstalled()

  return (
    <section
      aria-labelledby="landing-install-title"
      className="landing-section landing-sheet landing-install"
      id="install"
    >
      <div className="landing-install-intro">
        <p className="landing-install-eyebrow">{t('landing.installEyebrow')}</p>
        <h2 className="landing-install-title" id="landing-install-title">
          {t('landing.installTitle')}
        </h2>
        <p className="landing-install-lede">{t('landing.installLede')}</p>
        {installed ? (
          <p className="landing-install-done" role="status">
            <Icon name="success" />
            {t('landing.installDone')}
          </p>
        ) : canPrompt ? (
          <div className="landing-install-now">
            <Button
              leadingIcon="add"
              onClick={() => void promptInstall()}
              size="lg"
              variant="brand"
            >
              {t('landing.installNow')}
            </Button>
            <p className="landing-install-now-hint">
              {t('landing.installNowHint')}
            </p>
          </div>
        ) : null}
      </div>

      <div className="landing-install-guide">
        <SegmentedControl
          label={t('landing.installPlatformLabel')}
          mode="tabs"
          onChange={setChosen}
          options={PLATFORM_KEYS.map((key) => ({
            value: key,
            label: t(PLATFORMS[key].label),
            id: `landing-install-tab-${key}`,
            controls: `landing-install-panel-${key}`,
          }))}
          value={platform}
        />
        {PLATFORM_KEYS.map((key) => (
          <div
            aria-labelledby={`landing-install-tab-${key}`}
            className="landing-install-panel"
            hidden={key !== platform}
            id={`landing-install-panel-${key}`}
            key={key}
            role="tabpanel"
          >
            <ol className="landing-install-steps">
              {PLATFORMS[key].steps.map((glyph, index) => {
                // landing.installIphone1Title, landing.installIphone1Body…
                const step = `${PLATFORMS[key].label}${index + 1}`
                return (
                  <li className="landing-install-step" key={step}>
                    <span aria-hidden="true" className="landing-install-number">
                      {index + 1}
                    </span>
                    <div className="landing-install-text">
                      <h3 className="landing-install-step-title">
                        {t(`${step}Title` as MessageKey)}
                      </h3>
                      <p className="landing-install-step-body">
                        {t(`${step}Body` as MessageKey)}
                      </p>
                    </div>
                    <span aria-hidden="true" className="landing-install-key">
                      {glyph}
                    </span>
                  </li>
                )
              })}
            </ol>
          </div>
        ))}
      </div>
    </section>
  )
}
