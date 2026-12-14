import { useEffect, useRef } from 'react'
import { LandingFaq } from './LandingFaq'
import { LandingFinalCta } from './LandingFinalCta'
import { LandingHero } from './LandingHero'
import { LandingHowItWorks } from './LandingHowItWorks'
import { LandingInstall } from './LandingInstall'
import { LandingStatement } from './LandingStatement'
import { LandingTagline } from './LandingTagline'
import { LandingWhatYouGet } from './LandingWhatYouGet'
import './landing.css'

/**
 * The marketing page at `/`. One line per section, top to bottom; later
 * sections go after the tagline, in page order.
 */
export function LandingPage() {
  const ref = useRevealOnScroll()

  return (
    <main className="landing" id="main" ref={ref}>
      <LandingHero />
      <LandingTagline />
      <LandingHowItWorks />
      <LandingWhatYouGet />
      <LandingInstall />
      <LandingStatement />
      <LandingFaq />
      <LandingFinalCta />
    </main>
  )
}

/**
 * Scroll moments (Paper: Landing page / Scroll choreography). Marks the page
 * `data-motion` once this runs, so the CSS only hides a `data-reveal` section
 * when something will show it again; without JavaScript nothing is hidden.
 * A section gets `data-inview` once, when its top passes the lower quarter of
 * the screen (a margin, not a threshold, so a tall section still triggers).
 */
function useRevealOnScroll() {
  const ref = useRef<HTMLElement>(null)

  useEffect(() => {
    const landing = ref.current
    if (!landing) return
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          entry.target.setAttribute('data-inview', '')
          observer.unobserve(entry.target)
        }
      },
      { rootMargin: '0px 0px -25% 0px' },
    )
    for (const section of landing.querySelectorAll('[data-reveal]')) {
      observer.observe(section)
    }
    landing.setAttribute('data-motion', '')
    return () => observer.disconnect()
  }, [])

  return ref
}
