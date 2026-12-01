/* global browser, emit */
// Landing page harness; see LANDING.md. Checks are grouped by section, in page
// order: later landing PRs add their copy to `copy` and a section to
// `sections`, and every section runs at both widths in both locales.
const base = 'http://127.0.0.1:3104'
const wait = (condition) => ['wait', '--fn', `Boolean(${condition})`]
const check = (condition, message) => [
  'eval',
  `(() => { if (!(${condition})) throw new Error(${JSON.stringify(message)}); return true })()`,
]
const $ = (selector) => `document.querySelector(${JSON.stringify(selector)})`
const text = (selector) => `${$(selector)}?.textContent.trim()`
const shown = (selector) =>
  `(${$(selector)} && getComputedStyle(${$(selector)}).display !== 'none')`
const rect = (selector) => `${$(selector)}.getBoundingClientRect()`
const href = (selector) => `${$(selector)}?.getAttribute('href')`
const settled = wait(
  `Object.keys(${$('.landing-hero-cta')} ?? {}).some(key => key.startsWith('__react')) && ${$('.header-auth')}?.getAttribute('aria-busy') === 'false'`,
)

const copy = {
  en: {
    nav: { login: 'Log in', start: 'Start for free', signup: 'Sign up' },
    hero: {
      eyebrow: 'Your week’s menu in 2 minutes',
      title: 'What’s for dinner? Already sorted.',
      lede: 'Jot down the dishes you already cook.',
      cta: 'Plan my week',
      free: 'Free · no card needed',
      today: 'Thu 4',
    },
    tagline: {
      caption: 'Three verbs, one week sorted',
      verbs: ['plan', 'cook', 'enjoy'],
    },
  },
  es: {
    nav: { login: 'Entrar', start: 'Empezar gratis', signup: 'Registrarse' },
    hero: {
      eyebrow: 'Tu menú de la semana, en 2 minutos',
      title: '¿Qué comemos hoy? Ya está pensado.',
      lede: 'Apunta los platos que ya cocinas.',
      cta: 'Planear mi semana',
      free: 'Gratis · sin tarjeta',
      today: 'Jue 4',
    },
    tagline: {
      caption: 'Tres verbos, una semana resuelta',
      verbs: ['planea', 'cocina', 'disfruta'],
    },
  },
}
const prefixOf = (locale) => (locale === 'es' ? '/es' : '')

const sections = [
  {
    name: 'shell',
    checks: ({ locale }) => [
      check(
        `location.pathname === '${prefixOf(locale) || '/'}' && document.documentElement.lang === '${locale}'`,
        'route and lang',
      ),
      check(
        `${$('main#main.landing')} && document.querySelectorAll('h1').length === 1`,
        'one main landing, one h1',
      ),
      check(
        `!document.body.innerText.includes('landing.') && !document.body.innerText.includes('home.')`,
        'no raw message keys',
      ),
      check(
        `document.documentElement.scrollWidth <= innerWidth`,
        'no horizontal scroll',
      ),
    ],
  },
  {
    name: 'header',
    checks: ({ locale }) => {
      const { nav } = copy[locale]
      return [
        check(
          `${$('.site-header[data-landing]')} && ${text('.header-login')} === '${nav.login}' && ${href('.header-login')} === '${prefixOf(locale)}/login'`,
          'Log in goes to /login in this locale',
        ),
        check(
          `${text('.header-signup')} === '${nav.start}' && ${href('.header-signup')} === '${prefixOf(locale)}/weekly-menu-planner'`,
          'Start for free goes to the planner in this locale',
        ),
        check(
          `${shown('.header-login')} && ${shown('.header-signup')}`,
          'both header buttons show',
        ),
      ]
    },
  },
  {
    name: 'hero',
    checks: ({ locale, phone }) => {
      const { hero } = copy[locale]
      return [
        check(
          `${text('h1')} === ${JSON.stringify(hero.title)} && ${text('.landing-hero-eyebrow')} === ${JSON.stringify(hero.eyebrow)}`,
          'title and eyebrow',
        ),
        check(
          `${text('.landing-hero-lede')}.startsWith(${JSON.stringify(hero.lede)}) && ${text('.landing-hero-free')} === ${JSON.stringify(hero.free)}`,
          'lede and free note',
        ),
        check(
          `${text('.landing-hero-cta')} === ${JSON.stringify(hero.cta)} && ${href('.landing-hero-cta')} === '${prefixOf(locale)}/weekly-menu-planner'`,
          'CTA goes to the planner in this locale',
        ),
        check(
          `${$('.landing-hero-notes')}.getAttribute('aria-hidden') === 'true' && !${$('.landing-hero-notes')}.querySelector('a, button, input, [tabindex]')`,
          'notes are hidden from assistive tech and hold nothing focusable',
        ),
        check(
          `[...document.querySelectorAll('.landing-hero-notes .day-note')].filter(note => getComputedStyle(note).display !== 'none').length === ${phone ? 3 : 4} && ${text('.landing-hero-thu .day-note-title')} === '${hero.today}'`,
          `${phone ? 3 : 4} notes show, today first`,
        ),
        check(
          `[...document.querySelectorAll('.landing-hero-notes .day-note')].filter(note => getComputedStyle(note).display !== 'none').every(note => { const box = note.getBoundingClientRect(), board = ${rect('.landing-hero')}; return box.top > board.top && box.bottom - box.height / 2 < board.bottom })`,
          'every shown note sits on the board (at most its lower half bleeds off)',
        ),
        check(
          `getComputedStyle(${$('.day-note-title')}).fontVariationSettings.includes('"wdth" 75')`,
          'note titles use the condensed width',
        ),
        phone
          ? check(
              `${rect('.landing-hero-cta')}.width === ${rect('.landing-hero-actions')}.width && ${rect('.landing-hero-notes')}.top >= ${rect('.landing-hero-free')}.bottom`,
              'phone: full-width CTA, notes under the copy',
            )
          : check(
              `${rect('.landing-hero-fri')}.left > ${rect('.landing-hero-lede')}.right`,
              'desktop: notes beside the copy',
            ),
      ]
    },
  },
  {
    name: 'tagline',
    checks: ({ locale, phone }) => {
      const { tagline } = copy[locale]
      const verbs = `.landing-tagline-verbs`
      const lines = `(${rect(verbs)}.height / parseFloat(getComputedStyle(${$(verbs)}).lineHeight))`
      return [
        check(
          `${text('.landing-tagline-caption')} === ${JSON.stringify(tagline.caption)} && [...${$(verbs)}.querySelectorAll('span:not([aria-hidden])')].map(word => word.textContent).join(' ') === ${JSON.stringify(tagline.verbs.join(' '))}`,
          'caption and verbs',
        ),
        check(
          `[...${$(verbs)}.querySelectorAll('.landing-tagline-dot')].every(dot => dot.getAttribute('aria-hidden') === 'true')`,
          'dots are hidden from assistive tech',
        ),
        phone
          ? check(
              `Math.round(${lines}) === 3 && !${shown('.landing-tagline-dot')}`,
              'phone: one verb per line, no dots',
            )
          : check(`Math.round(${lines}) === 1`, 'desktop: one line'),
      ]
    },
  },
]

let failed = 0
async function scenario(name, steps) {
  try {
    for (const step of steps) {
      const result = await browser(Array.isArray(step) ? { args: step } : step)
      if (!result.success)
        throw new Error(JSON.stringify(result.error ?? result.data))
    }
    emit({ scenario: name, verdict: 'PASS' })
  } catch (error) {
    failed++
    emit({ scenario: name, verdict: 'FAIL', error: String(error) })
  }
}

const viewports = [
  { label: 'desktop', width: 1440, height: 900, phone: false },
  { label: 'phone', width: 390, height: 844, phone: true },
]

for (const viewport of viewports) {
  for (const locale of ['en', 'es']) {
    const page = `${viewport.label} ${locale}`
    await scenario(`${page}: open`, [
      ['set', 'viewport', String(viewport.width), String(viewport.height)],
      ['open', `${base}${prefixOf(locale) || '/'}`],
      settled,
    ])
    for (const section of sections) {
      await scenario(
        `${page}: ${section.name}`,
        section.checks({ locale, phone: viewport.phone }),
      )
    }
    await scenario(`${page}: screenshot`, [
      ['wait', '--fn', 'document.fonts.status === "loaded"'],
      [
        'screenshot',
        '--full',
        // Absolute: the browser daemon may not share this working directory.
        `${process.cwd()}/e2e/artifacts/landing/${viewport.label}-${locale}.png`,
      ],
    ])
  }
}

await scenario('Plan my week keeps /es and reaches the planner', [
  ['set', 'viewport', '390', '844'],
  ['open', `${base}/es`],
  settled,
  ['click', '.landing-hero-cta'],
  wait(`location.pathname === '/es/weekly-menu-planner'`),
])

await scenario(
  'the landing header stays on the landing: the planner keeps Sign up',
  [
    wait(`${$('.header-auth')}?.getAttribute('aria-busy') === 'false'`),
    check(
      `!${$('.site-header[data-landing]')} && ${text('.header-signup')} === '${copy.es.nav.signup}'`,
      'planner header is the usual one',
    ),
  ],
)

await scenario('header Log in keeps /es and opens the log in page', [
  ['set', 'viewport', '1440', '900'],
  ['open', `${base}/es`],
  settled,
  ['click', '.header-login'],
  wait(`location.pathname === '/es/login'`),
])

await scenario('signed in, the landing header shows the account menu', [
  ['eval', `sessionStorage.setItem('landing:signedIn', 'true'); true`],
  ['open', `${base}/`],
  wait(`${$('.header-avatar')}`),
  check(
    `!${$('.header-login')} && !${$('.header-signup')}`,
    'no sign-up buttons',
  ),
  ['eval', `sessionStorage.removeItem('landing:signedIn'); true`],
])

if (failed) emit({ summary: `${failed} scenario(s) failed`, verdict: 'FAIL' })
