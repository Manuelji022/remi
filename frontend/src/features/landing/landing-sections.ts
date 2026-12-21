import type { MessageKey } from '#/shared/i18n/messages'

/** The landing page's sections, in page order: linked from the header (on
 *  the landing) and from the footer (everywhere). */
export const landingSections = [
  { hash: 'how-it-works', label: 'landing.navHowItWorks' },
  { hash: 'what-you-get', label: 'landing.navWhatYouGet' },
  { hash: 'install', label: 'landing.navInstall' },
  { hash: 'faq', label: 'landing.navFaq' },
] as const satisfies ReadonlyArray<{ hash: string; label: MessageKey }>
