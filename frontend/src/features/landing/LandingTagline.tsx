import { Fragment } from 'react'
import type { CSSProperties } from 'react'
import { useI18n } from '#/shared/i18n'
import './landing-tagline.css'

/**
 * The footer's promise, said large. As it scrolls in, the words surface left
 * to right out of a blur, following the scroll (after Linear's headlines).
 */
export function LandingTagline() {
  const { t } = useI18n()
  const line = t('landing.tagline')
  const words = line.split(' ')

  return (
    <section className="landing-section landing-tagline" data-reveal>
      <p className="landing-tagline-line">
        {/* Read as one sentence; the words below are for the eye only. */}
        <span className="landing-tagline-said visually-hidden">{line}</span>
        <span
          aria-hidden="true"
          style={{ '--count': words.length } as CSSProperties}
        >
          {words.map((word, i) => (
            <Fragment key={`${word}-${i}`}>
              {i > 0 && ' '}
              <span
                className="landing-tagline-word"
                style={{ '--i': i } as CSSProperties}
              >
                {word}
              </span>
            </Fragment>
          ))}
        </span>
      </p>
    </section>
  )
}
