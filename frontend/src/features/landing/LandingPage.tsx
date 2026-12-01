import { LandingHero } from './LandingHero'
import { LandingHowItWorks } from './LandingHowItWorks'
import { LandingTagline } from './LandingTagline'
import './landing.css'

/**
 * The marketing page at `/`. One line per section, top to bottom; later
 * sections go after the tagline, in page order.
 */
export function LandingPage() {
  return (
    <main className="landing" id="main">
      <LandingHero />
      <LandingTagline />
      <LandingHowItWorks />
    </main>
  )
}
