import { LandingFaq } from './LandingFaq'
import { LandingFinalCta } from './LandingFinalCta'
import { LandingHero } from './LandingHero'
import { LandingHowItWorks } from './LandingHowItWorks'
import { LandingStatement } from './LandingStatement'
import { LandingTagline } from './LandingTagline'
import { LandingWhatYouGet } from './LandingWhatYouGet'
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
      <LandingWhatYouGet />
      <LandingStatement />
      <LandingFaq />
      <LandingFinalCta />
    </main>
  )
}
