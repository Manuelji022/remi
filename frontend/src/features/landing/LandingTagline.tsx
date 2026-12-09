import { Fragment } from 'react'
import type { CSSProperties } from 'react'
import { useI18n } from '#/shared/i18n'
import './landing-tagline.css'

/** `--i`: the letter's or dot's place in the line, for the stagger. */
const order = (i: number) => ({ '--i': i }) as CSSProperties

export function LandingTagline() {
  const { t } = useI18n()
  const verbs = [
    t('landing.taglinePlan'),
    t('landing.taglineCook'),
    t('landing.taglineEnjoy'),
  ]
  // Where each verb starts in the line: its letters, plus one dot per verb
  // before it.
  const starts = verbs.map((_, w) =>
    verbs.slice(0, w).reduce((sum, verb) => sum + [...verb].length + 1, 0),
  )
  const count = starts[verbs.length - 1] + [...verbs[verbs.length - 1]].length

  return (
    <section className="landing-section landing-tagline" data-reveal>
      <p className="landing-tagline-caption">{t('landing.taglineCaption')}</p>
      <p
        className="landing-tagline-verbs"
        style={{ '--count': count } as CSSProperties}
      >
        {/* Read as words; the letters below are for the eye only. */}
        <span className="landing-tagline-said">{verbs.join(' ')}</span>
        <span aria-hidden="true" className="landing-tagline-shown">
          {verbs.map((verb, w) => (
            <Fragment key={verb}>
              {w > 0 && (
                <>
                  {' '}
                  <span
                    className="landing-tagline-dot"
                    style={order(starts[w] - 1)}
                  >
                    ·
                  </span>{' '}
                </>
              )}
              <span
                className={
                  w === verbs.length - 1 ? 'landing-tagline-pop' : undefined
                }
              >
                {[...verb].map((letter, l) => (
                  <span
                    className="landing-tagline-letter"
                    key={`${verb}-${l}`}
                    style={order(starts[w] + l)}
                  >
                    {letter}
                  </span>
                ))}
              </span>
            </Fragment>
          ))}
        </span>
      </p>
    </section>
  )
}
