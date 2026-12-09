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
// Hydrated, and the hero deal-in has finished (finished animations drop off,
// so the boxes are where they rest).
const settled = wait(
  `Object.keys(${$('.header-logo')} ?? {}).some(key => key.startsWith('__react')) && ${$('.header-auth')}?.getAttribute('aria-busy') === 'false' && ${$('.landing-hero')}.getAnimations({ subtree: true }).length === 0`,
)
// The hero's shown elements that declare a CSS animation, as
// [last class, animation name, delay in ms, duration in ms].
const heroAnimations = `[${$('.landing-hero')}, ...${$('.landing-hero')}.querySelectorAll('*')].map(node => [node, getComputedStyle(node)]).filter(([node, style]) => style.animationName !== 'none' && node.checkVisibility()).map(([node, style]) => [node.classList[node.classList.length - 1], style.animationName, parseFloat(style.animationDelay) * 1000, parseFloat(style.animationDuration) * 1000])`

const copy = {
  en: {
    nav: {
      login: 'Log in',
      start: 'Create account',
      sectionsLabel: 'Sections',
      sections: ['How it works', 'What you get', 'Questions'],
    },
    hero: {
      eyebrow: 'Your week’s menu in 2 minutes',
      title: 'What’s for dinner? Already sorted.',
      lede: 'Jot down the dishes you already cook.',
      sundayDinner: 'Lentils',
      today: 'Thu 4',
    },
    tagline: {
      caption: 'Three verbs, one week sorted',
      verbs: ['plan', 'cook', 'enjoy'],
    },
    how: {
      head: ['How it works', 'Three steps.\nNot one more.'],
      steps: [
        ['Jot down your usual dishes', 'The name is enough'],
        ['Remi plans your week', 'Lunches and dinners'],
        ['Your shopping list, already written', 'Remi adds up'],
      ],
    },
    whatYouGet: {
      intro: [
        'What you get',
        'Everything you used to stick on the fridge.',
        'The notes, the list and the “so what’s for dinner?”, finally in one place.',
      ],
      rows: [
        ['Weekly menu', 'tries not to repeat the week before'],
        ['Shopping list', 'the amounts add up'],
        ['Swap a dish', 'Before you save the week'],
        ['Your quirks, respected', 'only fills the meals you need'],
        ['On your phone and computer', 'With your account'],
      ],
    },
    statement: {
      line: 'The cooking is still yours. Deciding what to cook isn’t.',
      pop: 'Deciding what to cook isn’t.',
      copy: 'Remi doesn’t tell you what to eat',
    },
    faq: {
      eyebrow: 'Questions',
      title: 'What people usually ask',
      questions: [
        'How much does it cost?',
        'What if I’m eating out or have leftovers?',
        'Do I have to find new recipes?',
      ],
      answers: [
        'Nothing. Remi is free',
        'Mark that day as “Eat out”',
        'No. Remi works with the dishes you already cook. One lunch and one dinner',
      ],
    },
    cta: {
      title: 'Your first week, in 2\u00a0minutes.',
      line: 'Free. No card. No diets.',
      start: 'Create account',
      login: 'I already have an account',
    },
  },
  es: {
    nav: {
      login: 'Entrar',
      start: 'Crear cuenta',
      sectionsLabel: 'Secciones',
      sections: ['Cómo funciona', 'Qué incluye', 'Preguntas'],
    },
    hero: {
      eyebrow: 'Tu menú de la semana, en 2 minutos',
      title: '¿Qué comemos hoy? Ya está pensado.',
      lede: 'Apunta los platos que ya cocinas.',
      sundayDinner: 'Lentejas',
      today: 'Jue 4',
    },
    tagline: {
      caption: 'Tres verbos, una semana resuelta',
      verbs: ['planea', 'cocina', 'disfruta'],
    },
    how: {
      head: ['Cómo funciona', 'Tres pasos.\nNi uno más.'],
      steps: [
        ['Apunta tus platos de siempre', 'Basta con el nombre'],
        ['Remi reparte tu semana', 'Comidas y cenas'],
        ['La compra, ya apuntada', 'Remi suma'],
      ],
    },
    whatYouGet: {
      intro: [
        'Qué incluye',
        'Todo lo que pegabas en la nevera.',
        'Las notas, la lista y el «¿y hoy qué?», por fin en un solo sitio.',
      ],
      rows: [
        ['Menú semanal', 'procura no repetir lo de la semana anterior'],
        ['Lista de la compra', 'las cantidades se suman'],
        ['Cambia un plato', 'Antes de guardar la semana'],
        ['Tus manías, respetadas', 'solo rellena las comidas que necesitas'],
        ['En el móvil y en el ordenador', 'Con tu cuenta'],
      ],
    },
    statement: {
      line: 'Cocinar sigue siendo cosa tuya. Pensar qué, ya no.',
      pop: 'Pensar qué, ya no.',
      copy: 'Remi no te dice qué comer',
    },
    faq: {
      eyebrow: 'Preguntas',
      title: 'Lo que suele preguntarse',
      questions: [
        '¿Cuánto cuesta?',
        '¿Y si un día como fuera o tengo sobras?',
        '¿Tengo que buscar recetas nuevas?',
      ],
      answers: [
        'Nada. Remi es gratis',
        'Marca ese día como «Comer fuera»',
        'No. Remi trabaja con los platos que ya cocinas. Para empezar basta con uno de comida',
      ],
    },
    cta: {
      title: 'Tu primera semana, en 2 minutos.',
      line: 'Gratis. Sin tarjeta. Sin dietas.',
      start: 'Crear cuenta',
      login: 'Ya tengo cuenta',
    },
  },
}
const prefixOf = (locale) => (locale === 'es' ? '/es' : '')
const alternateOf = (locale) => (locale === 'es' ? 'en' : 'es')
const languageLink = '.header-auth a[hreflang]'
const all = (selector) =>
  `[...document.querySelectorAll(${JSON.stringify(selector)})]`
const visible = (selector) =>
  `${all(selector)}.filter(node => getComputedStyle(node).display !== 'none')`
// Rotated boxes included: the bounding box is what the panel would clip.
const inside = (selector) =>
  `${visible(selector)}.every(node => { const box = node.getBoundingClientRect(), panel = node.closest('.landing-how-visual').getBoundingClientRect(); return box.left >= panel.left && box.right <= panel.right && box.top >= panel.top && box.bottom <= panel.bottom })`
const faqItems = `[...document.querySelectorAll('.landing-faq-item')]`
const faqSummary = (n) => `.landing-faq-item:nth-of-type(${n}) summary`
// Open state, answer visibility and the one icon shown must agree.
const faqState = (open) =>
  check(
    `${faqItems}.every((item, i) => { const expected = ${JSON.stringify(open)}.includes(i + 1), seen = selector => getComputedStyle(item.querySelector(selector)).display !== 'none'; return item.open === expected && item.querySelector('.landing-faq-answer').checkVisibility() === expected && seen('.landing-faq-minus') === expected && seen('.landing-faq-plus') !== expected })`,
    `FAQ items open: ${open.join(', ') || 'none'}`,
  )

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
    checks: ({ locale, phone }) => {
      const { nav } = copy[locale]
      const alternate = alternateOf(locale)
      return [
        check(`${text('.header-logo')} === 'remi'`, 'wordmark is remi'),
        check(
          `${shown(languageLink)} && ${$(languageLink)}.hreflang === '${alternate}' && ${href(languageLink)} === '${prefixOf(alternate) || '/'}' && !${$('.site-footer a[hreflang]')}`,
          'interface language link lives next to the account controls, not in the footer',
        ),
        check(
          `${$('.site-header[data-landing]')} && ${text('.header-login')} === '${nav.login}' && ${href('.header-login')} === '${prefixOf(locale)}/login'`,
          'Log in goes to /login in this locale',
        ),
        check(
          `${text('.header-signup')} === '${nav.start}' && ${href('.header-signup')} === '${prefixOf(locale)}/signup'`,
          'Create account goes to signup in this locale',
        ),
        check(
          `${shown('.header-login')} && ${shown('.header-signup')} && ${rect('.header-auth')}.right <= innerWidth && ${rect('.header-logo')}.right <= ${rect('.header-auth')}.left`,
          'both header buttons fit alongside the logo and language link',
        ),
        check(
          `(nav => nav?.getAttribute('aria-label') === ${JSON.stringify(nav.sectionsLabel)} && [...document.querySelectorAll('.site-header nav.header-sections a')].map(link => link.textContent.trim() + '>' + link.getAttribute('href')).join('|') === ${JSON.stringify(nav.sections.map((label, i) => `${label}>#${['how-it-works', 'what-you-get', 'faq'][i]}`).join('|'))})(${$('.site-header nav.header-sections')})`,
          'section links: named nav, translated, in-page hrefs',
        ),
        check(
          `[...document.querySelectorAll('.site-header nav.header-sections a')].every(link => document.getElementById(link.getAttribute('href').slice(1))?.matches('main#main > section'))`,
          'every section link has a target section',
        ),
        phone
          ? check(`!${shown('.header-sections')}`, 'phone: no section links')
          : check(
              `${shown('.header-sections')} && (() => { const header = ${rect('.site-header')}.bottom, results = ['how-it-works', 'what-you-get', 'faq'].map(id => { const target = document.getElementById(id); target.scrollIntoView(); return target.getBoundingClientRect().top >= header }); scrollTo(0, 0); return results.every(Boolean) })()`,
              'desktop: links show and each jump clears the sticky header',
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
          `${text('.landing-hero-lede')}.startsWith(${JSON.stringify(hero.lede)}) && !${$('.landing-hero :is(a, button, .landing-hero-free)')}`,
          'the hero keeps its copy but has no CTA or jump link',
        ),
        check(
          `${$('.landing-hero-notes')}.getAttribute('aria-hidden') === 'true' && !${$('.landing-hero-notes')}.querySelector('a, button, input, [tabindex]')`,
          'notes are hidden from assistive tech and hold nothing focusable',
        ),
        check(
          `${visible('.landing-hero-notes .day-note')}.length === 4 && ${text('.landing-hero-thu .day-note-title')} === '${hero.today}'`,
          'all four notes show, including today',
        ),
        check(
          `${visible('.landing-hero-sun .day-note-slot')}.length === 2 && ${visible('.landing-hero-sun .day-note-slot')}.every(slot => { const style = getComputedStyle(slot); return style.backgroundColor === 'rgb(255, 255, 255)' && style.borderStyle !== 'dashed' }) && ${text('.landing-hero-sun .day-note-slot:last-child .day-note-slot-meal')} === '${hero.sundayDinner}'`,
          'Sunday shows two white meal slots, with lentils for dinner',
        ),
        check(
          `${visible('.landing-hero-notes .day-note')}.every(note => { const box = note.getBoundingClientRect(), board = ${rect('.landing-hero')}; return box.width > 0 && box.height > 0 && box.left >= board.left - 1 && box.right <= board.right + 1 && box.top >= board.top && box.bottom <= board.bottom + 1 }) && ${rect('.landing-hero-fri')}.right <= ${rect('.landing-hero-sun')}.right && ${rect('.landing-hero-fri')}.top < ${rect('.landing-hero-sun')}.top`,
          'the four staggered cards fit on the board',
        ),
        check(
          `getComputedStyle(${$('.day-note-title')}).fontVariationSettings.includes('"wdth" 75')`,
          'note titles use the condensed width',
        ),
        phone
          ? check(
              `${rect('.landing-hero-fri')}.top >= ${rect('.landing-hero-lede')}.bottom`,
              'phone: notes under the copy',
            )
          : check(
              `${rect('.landing-hero-fri')}.left > ${rect('.landing-hero-lede')}.right`,
              'desktop: notes beside the copy',
            ),
      ]
    },
  },
  {
    name: 'hero motion',
    checks: () => {
      const expected = [
        ['landing-hero-copy', 'landing-hero-rise', 0],
        ['landing-hero-fri', 'landing-hero-drop', 160],
        ['landing-hero-sun', 'landing-hero-drop', 240],
        ['landing-hero-thu', 'landing-hero-drop', 320],
        ['landing-hero-sat', 'landing-hero-peek', 400],
        ['day-note-tape', 'landing-hero-tape', 720],
      ]
      return [
        check(
          `JSON.stringify(${heroAnimations}.map(a => a.slice(0, 3)).sort((a, b) => a[2] - b[2])) === ${JSON.stringify(JSON.stringify(expected))}`,
          'copy at 0, notes dealt one by one, then the tape',
        ),
        check(
          `[...document.querySelectorAll('.landing-hero-notes .day-note')].filter(note => getComputedStyle(note).display !== 'none').every(note => { const style = getComputedStyle(note); return style.transform === 'none' && style.opacity === '1' && style.rotate.endsWith('deg') && style.rotate !== '0deg' })`,
          'every note rests at its drawn tilt, fully opaque',
        ),
        check(
          `getComputedStyle(${$('.landing-hero-copy')}).translate === 'none' && getComputedStyle(${$('.landing-hero-copy')}).opacity === '1'`,
          'copy rests in place',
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
          `${text('.landing-tagline-caption')} === ${JSON.stringify(tagline.caption)} && ${text('.landing-tagline-said')} === ${JSON.stringify(tagline.verbs.join(' '))}`,
          'caption and verbs',
        ),
        check(
          `${$('.landing-tagline-shown')}.getAttribute('aria-hidden') === 'true' && [...${$(verbs)}.querySelectorAll('.landing-tagline-letter')].map(letter => letter.textContent).join('') === ${JSON.stringify(tagline.verbs.join(''))}`,
          'letters spell the verbs, hidden from assistive tech',
        ),
        check(
          `[...${$(verbs)}.querySelectorAll('.landing-tagline-dot')].every(dot => dot.closest('[aria-hidden="true"]'))`,
          'dots are hidden from assistive tech',
        ),
        check(
          `getComputedStyle(${$('.landing-tagline-caption')}).fontSize === '${phone ? 14 : 17}px'`,
          'caption is enlarged on desktop but unchanged on phone',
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
  {
    name: 'tagline motion',
    checks: () => {
      const tag = $('.landing-tagline')
      // In line order; on phone the dots are hidden but keep their turn.
      const lettersAndDots = `[...${tag}.querySelectorAll('.landing-tagline-letter, .landing-tagline-dot')]`
      const marks = `${lettersAndDots}.filter(node => node.checkVisibility())`
      return [
        check(
          `${$('main.landing')}.hasAttribute('data-motion') && !${tag}.hasAttribute('data-inview') && ${marks}.every(node => getComputedStyle(node).opacity === '0')`,
          'below the fold: not played yet, letters waiting',
        ),
        ['eval', `${tag}.scrollIntoView({ block: 'center' }); true`],
        wait(`${tag}.hasAttribute('data-inview')`),
        check(
          `${lettersAndDots}.every((node, i) => Math.abs(parseFloat(getComputedStyle(node).animationDelay) * 1000 - i * 40) < 1 && getComputedStyle(node).animationName === (node.matches('.landing-tagline-dot') ? 'landing-tagline-dot' : 'landing-tagline-letter'))`,
          'letters and dots go left to right, one --stagger apart',
        ),
        check(
          `getComputedStyle(${$('.landing-tagline-pop')}).color === 'rgb(21, 21, 21)'`,
          'the last verb waits in ink',
        ),
        wait(`${tag}.getAnimations({ subtree: true }).length === 0`),
        check(
          `${marks}.every(node => getComputedStyle(node).opacity === '1' && getComputedStyle(node).translate === 'none') && getComputedStyle(${$('.landing-tagline-pop')}).color === 'rgb(255, 90, 54)'`,
          'letters rest in place; the last verb ends tomato',
        ),
        ['eval', `scrollTo(0, 0); ${tag}.scrollIntoView({ block: 'center' }); true`],
        check(
          `${tag}.getAnimations({ subtree: true }).length === 0`,
          'scrolling back does not play it again',
        ),
      ]
    },
  },
  {
    name: 'how it works',
    checks: ({ locale, phone }) => {
      const { how } = copy[locale]
      const root = '#how-it-works'
      const texts = (selector) =>
        `JSON.stringify(${all(selector)}.map(node => node.textContent.trim()))`
      const json = (value) => JSON.stringify(JSON.stringify(value))
      const stepBoxes = `${all('.landing-how-step')}.map(step => ({ words: step.querySelector('.landing-how-text').getBoundingClientRect(), art: step.querySelector('.landing-how-visual').getBoundingClientRect() }))`
      // Notes in a row share a centre line, give or take their stagger.
      const rows = `(() => { const tops = ${all('.landing-how-day')}.map(day => day.offsetTop + day.offsetHeight / 2).sort((a, b) => a - b); return tops.reduce((groups, top, i) => { if (i && top - tops[i - 1] < 60) groups.at(-1).push(top); else groups.push([top]); return groups }, []).map(group => group.length).join('+') })()`
      return [
        check(
          `${$('.landing-tagline')}.nextElementSibling === ${$(root)} && document.getElementById(${$(root)}.getAttribute('aria-labelledby'))?.tagName === 'H2'`,
          'section follows the tagline and is named by its h2',
        ),
        check(
          `${texts(`${root} .landing-how-head :is(p, h2)`)} === ${json(how.head)}`,
          'eyebrow and title, no intro paragraph',
        ),
        check(
          `${$(root)}.querySelectorAll('ol').length === 1 && ${all(`${root} ol > li`)}.length === 3 && ${texts(`${root} ol > li h3`)} === ${json(how.steps.map(([title]) => title))}`,
          'three steps in one ordered list, in order',
        ),
        check(
          `${all('.landing-how-step-body')}.map((body, i) => body.textContent.startsWith(${JSON.stringify(how.steps.map(([, start]) => start))}[i])).join() === 'true,true,true' && !document.body.innerText.includes('landing.')`,
          'step texts, no raw keys',
        ),
        check(
          `${all('.landing-how-number, .landing-how-visual')}.every(node => node.getAttribute('aria-hidden') === 'true') && ${all('.landing-how-visual')}.every(art => !art.querySelector('a, button, input, [tabindex]'))`,
          'numbers and visuals are hidden from assistive tech, nothing focusable',
        ),
        check(
          `${visible('.landing-how-chip')}.length === ${phone ? 2 : 5} && ${all('.landing-how-day')}.length === 7 && ${rows} === '${phone ? '4+3' : '7'}'`,
          phone ? 'phone: two chips, week is 4+3' : 'five chips, week in one row',
        ),
        check(
          `!${$('.landing-how-plan, .landing-how-toast')}`,
          'week illustration has no decorative Plan week control or toast',
        ),
        check(
          // Layout sizes, so the note's tilt does not skew the comparison.
          `${all('.landing-how-meal')}.every(meal => { const day = meal.parentElement, tilt = day.style.rotate; day.style.rotate = '0deg'; const range = document.createRange(); range.selectNodeContents(meal); const style = getComputedStyle(meal), room = meal.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight), fits = range.getBoundingClientRect().width <= room; day.style.rotate = tilt; return fits })`,
          'every meal fits inside its slot padding',
        ),
        check(
          inside(
            '.landing-how-chip, .landing-how-dish, .landing-how-day, .landing-how-copied',
          ),
          'nothing but the ticket is cut off by its panel',
        ),
        check(
          `(() => { const ticket = ${rect('.landing-how-ticket')}, panel = ${$('.landing-how-ticket')}.parentElement.getBoundingClientRect(); return ticket.left >= panel.left && ticket.right <= panel.right && ticket.top >= panel.top && ticket.bottom > panel.bottom })()`,
          'the ticket bleeds off the bottom only',
        ),
        phone
          ? check(
              `${stepBoxes}.every(({ words, art }) => art.bottom <= words.top) && ${all('.landing-how-visual')}.map(art => art.offsetHeight).join() === '350,430,380'`,
              'phone: visual first, 350 / 430 / 380 tall',
            )
          : check(
              `${stepBoxes}.map(({ words, art }) => art.left >= words.right ? 'right' : art.right <= words.left ? 'left' : 'stacked').join() === 'right,left,right' && ${all('.landing-how-visual')}.every(art => art.offsetHeight === 400)`,
              'desktop: side-by-side steps, step 2 mirrored',
            ),
        check(
          `document.documentElement.scrollWidth <= innerWidth`,
          'no horizontal scroll',
        ),
      ]
    },
  },
  {
    name: 'how it works motion',
    checks: ({ phone }) => {
      const steps = `[...document.querySelectorAll('.landing-how-step')]`
      const style = (n) =>
        `getComputedStyle(document.querySelector('.landing-how-step:nth-child(${n})'))`
      // Where each step sits in the flow, unaffected by sticking or transforms.
      const flow = `${steps}.map(step => step.offsetTop + (step.offsetParent ? step.offsetParent.getBoundingClientRect().top + scrollY : 0))`
      if (phone)
        return [
          check(
            `${steps}.every(step => getComputedStyle(step).position === 'static' && getComputedStyle(step).animationName === 'none')`,
            'phone: no stack, no motion',
          ),
        ]
      return [
        ['eval', `scrollTo(0, 0); window.__flow = ${flow}; true`],
        check(
          `JSON.stringify(${steps}.map(step => [getComputedStyle(step).position, getComputedStyle(step).top])) === '[["sticky","120px"],["sticky","132px"],["sticky","144px"]]'`,
          'steps stick 120 from the top, 12 lower each',
        ),
        // Step 2 has docked: step 1 is covered and shrunk, step 2 settled.
        ['eval', `scrollTo(0, window.__flow[1] - 132 + 40); true`],
        wait(`${style(1)}.scale === '0.96' && ${style(2)}.rotate === '-1deg'`),
        check(
          `(() => { const box = document.querySelector('.landing-how-step:nth-child(2) .landing-how-text').getBoundingClientRect(), header = ${rect('.site-header')}; return box.top >= header.bottom && box.bottom <= innerHeight })()`,
          'the docked step reads in full, below the header',
        ),
        check(
          `${rect('.landing-how-step:nth-child(1)')}.top < ${rect('.landing-how-step:nth-child(2)')}.top + 12`,
          'the covered step peeks out above',
        ),
        // Step 3 has docked.
        ['eval', `scrollTo(0, window.__flow[2] - 144 + 20); true`],
        wait(`${style(2)}.scale === '0.96' && ${style(3)}.rotate === '1deg'`),
        // Back up: it follows the scroll both ways.
        ['eval', `scrollTo(0, window.__flow[1] - innerHeight); true`],
        wait(`${style(1)}.scale === '1' && ${style(2)}.rotate === '2deg'`),
      ]
    },
  },
  {
    name: 'what you get',
    checks: ({ locale, phone }) => {
      const { whatYouGet } = copy[locale]
      const root = 'section#what-you-get'
      const within = (selector) =>
        `[...document.querySelectorAll(${JSON.stringify(`${root} ${selector}`)})]`
      const size = (selector) =>
        `(style => style.fontSize + '/' + style.lineHeight)(getComputedStyle(${$(selector)}))`
      return [
        check(
          `${$(root)}?.previousElementSibling && ${$(root)}.nextElementSibling?.classList.contains('landing-statement') && Boolean(${$('.landing-tagline')}.compareDocumentPosition(${$(root)}) & Node.DOCUMENT_POSITION_FOLLOWING)`,
          '#what-you-get sits after the tagline, before the statement',
        ),
        check(
          `['.landing-features-eyebrow', '.landing-features-title', '.landing-features-lede'].map(name => document.querySelector(name)?.textContent.trim()).join('|') === ${JSON.stringify(whatYouGet.intro.join('|'))}`,
          'eyebrow, heading and intro',
        ),
        check(
          `(rows => rows.length === 5 && ${JSON.stringify(whatYouGet.rows)}.every(([name, claim], i) => rows[i].querySelector('h3')?.textContent.trim() === name && rows[i].querySelector('p').textContent.includes(claim)))(${within('ul > li')})`,
          'five rows, in order, with their titles and claims',
        ),
        check(
          `${$(root)}.getAttribute('aria-labelledby') === ${$(`${root} h2`)}.id`,
          'section is named by its h2',
        ),
        check(
          `${within('svg')}.length === 5 && ${within('svg')}.every(icon => icon.getAttribute('aria-hidden') === 'true' && icon.getAttribute('focusable') !== 'true' && getComputedStyle(icon).width === '24px') && !${$(root)}.querySelector('a, button, input, [tabindex]')`,
          'five decorative 24px icons, nothing focusable',
        ),
        check(
          `(tiles => new Set(tiles.map(tile => getComputedStyle(tile).backgroundColor)).size === 5 && tiles.map(tile => getComputedStyle(tile).rotate).join() === '-4deg,3deg,-2deg,4deg,-3deg' && tiles.every(tile => tile.offsetWidth === ${phone ? 44 : 52} && tile.offsetHeight === ${phone ? 44 : 52}))(${within('.landing-features-tile')})`,
          `five coloured, tilted ${phone ? 44 : 52}px tiles`,
        ),
        check(
          `${within('li')}.map(row => getComputedStyle(row).borderBottomWidth).join() === '1px,1px,1px,1px,0px'`,
          'hairlines between rows, none after the last',
        ),
        check(
          `${size('.landing-features-title')} === '${phone ? '40px/42px' : '56px/58px'}' && ${size('.landing-features-name')} === '${phone ? '20px/24px' : '24px/28px'}' && ${size('.landing-features-body')} === '${phone ? '15px/22px' : '16px/24px'}'`,
          'heading, row title and description type sizes',
        ),
        phone
          ? check(
              `${rect(root)}.width === 374 && ${rect('.landing-features-list')}.top >= ${rect('.landing-features-intro')}.bottom`,
              'phone: 374 board, rows under the heading',
            )
          : check(
              `${rect(root)}.width === 1200 && ${rect('.landing-features-intro')}.width === 400 && ${rect('.landing-features-list')}.left - ${rect('.landing-features-intro')}.right === 64 && ${rect('.landing-features-list')}.top === ${rect('.landing-features-intro')}.top`,
              'desktop: 1200 board, 400 heading column, 64 gap, rows beside it',
            ),
      ]
    },
  },
  {
    name: 'what you get motion',
    checks: () => {
      const list = $('.landing-features-list')
      const parts = `[...${list}.querySelectorAll('.landing-features-tile, .landing-features-text')]`
      const tiles = `[...${list}.querySelectorAll('.landing-features-tile')]`
      const tilts = ['-4deg', '3deg', '-2deg', '4deg', '-3deg']
      return [
        ['eval', 'scrollTo(0, 0); true'],
        check(
          `!${list}.hasAttribute('data-inview') && ${parts}.every(node => getComputedStyle(node).opacity === '0') && getComputedStyle(${$('.landing-features-intro')}).opacity === '1'`,
          'off screen: rows waiting, heading column shown',
        ),
        ['eval', `${list}.scrollIntoView({ block: 'center' }); true`],
        wait(`${list}.hasAttribute('data-inview')`),
        check(
          `${parts}.every(node => { const style = getComputedStyle(node), i = [...node.closest('ul').children].indexOf(node.closest('li')); return Math.abs(parseFloat(style.animationDelay) * 1000 - i * 80) < 1 && style.animationName === (node.matches('.landing-features-tile') ? 'landing-features-slap' : 'landing-features-rise') })`,
          'rows top to bottom, 80ms apart, sticker with its row',
        ),
        check(
          `getComputedStyle(${$('.landing-features-intro')}).animationName === 'none'`,
          'the heading column does not move',
        ),
        wait(`${list}.getAnimations({ subtree: true }).length === 0`),
        check(
          `${parts}.every(node => getComputedStyle(node).opacity === '1') && JSON.stringify(${tiles}.map(tile => getComputedStyle(tile).rotate)) === ${JSON.stringify(JSON.stringify(tilts))} && ${tiles}.every(tile => getComputedStyle(tile).transform === 'none' && getComputedStyle(tile).scale === 'none')`,
          'stickers rest at their drawn tilt, nothing left behind',
        ),
        ['hover', '.landing-features-row:nth-child(2)'],
        check(
          `${list}.getAnimations({ subtree: true }).length === 0 && getComputedStyle(${$('.landing-features-row:nth-child(2) .landing-features-tile')}).rotate === '3deg'`,
          'hovering a row does not move its sticker',
        ),
        ['eval', `scrollTo(0, 0); ${list}.scrollIntoView({ block: 'center' }); true`],
        check(
          `${list}.getAnimations({ subtree: true }).length === 0`,
          'scrolling back does not play it again',
        ),
      ]
    },
  },
  {
    name: 'statement',
    checks: ({ locale, phone }) => {
      const { statement } = copy[locale]
      const line = '.landing-statement-line'
      const style = (selector) => `getComputedStyle(${$(selector)})`
      return [
        check(
          `${text(line)}.replace(/\\s+/g, ' ') === ${JSON.stringify(statement.line)} && ${text('.landing-statement-copy')}.startsWith(${JSON.stringify(statement.copy)})`,
          'both sentences, spaced, and the paragraph',
        ),
        check(
          `${$(line)}.tagName === 'P' && !${$('.landing-statement')}.querySelector('h1, h2, h3')`,
          'the statement is not a heading',
        ),
        check(
          `${text('.landing-statement-pop')} === ${JSON.stringify(statement.pop)} && ${style('.landing-statement-pop')}.color !== ${style(line)}.color`,
          'second sentence in the accent colour',
        ),
        check(
          `${style(line)}.fontSize === '${phone ? '40px' : '72px'}' && Math.round(parseFloat(${style(line)}.lineHeight)) === ${phone ? 44 : 76} && ${style('.landing-statement')}.textAlign === 'center' && ${phone ? `${rect(line)}.width === 342` : `${rect('.landing-statement-copy')}.width <= 520`}`,
          'centred, at the drawn sizes',
        ),
      ]
    },
  },
  {
    name: 'faq',
    checks: ({ locale, phone }) => {
      const { faq } = copy[locale]
      return [
        check(
          `${$('section#faq')}?.getAttribute('aria-labelledby') === 'landing-faq-title' && ${text('#landing-faq-title')} === ${JSON.stringify(faq.title)} && ${text('.landing-faq-eyebrow')} === ${JSON.stringify(faq.eyebrow)}`,
          'section id, name, eyebrow and heading',
        ),
        check(
          `JSON.stringify(${faqItems}.map(item => item.querySelector('summary').textContent.trim())) === ${JSON.stringify(JSON.stringify(faq.questions))} && ${faqItems}.every((item, i) => item.querySelector('.landing-faq-answer').textContent.startsWith(${JSON.stringify(faq.answers)}[i]))`,
          'three questions with their answers',
        ),
        check(
          `${faqItems}.every(item => getComputedStyle(item.querySelector('summary')).listStyleType === 'none' && [...item.querySelectorAll('summary .icon')].every(icon => icon.getAttribute('aria-hidden') === 'true'))`,
          'no native marker; icons hidden from assistive tech',
        ),
        check(
          `[...document.querySelectorAll('.landing-faq, .landing-faq *')].every(el => getComputedStyle(el).animationName === 'none' && /^(0s(, )?)+$/.test(getComputedStyle(el).transitionDuration))`,
          'nothing in the FAQ animates',
        ),
        faqState([1]),
        ['click', faqSummary(2)],
        faqState([1, 2]),
        ['click', faqSummary(2)],
        faqState([1]),
        ['click', faqSummary(1)],
        faqState([]),
        ['focus', faqSummary(1)],
        ['press', 'Enter'],
        faqState([1]),
        ['press', 'Tab'],
        check(
          `document.activeElement === ${$(faqSummary(2))}`,
          'Tab reaches the next question',
        ),
        ['eval', 'document.activeElement.blur(); true'],
        check(
          `${faqItems}.every(item => { const icon = [...item.querySelectorAll('summary .icon')].find(el => getComputedStyle(el).display !== 'none').getBoundingClientRect(); return Math.round(icon.width) === 20 && icon.right <= innerWidth })`,
          'every icon keeps its size on screen',
        ),
        phone
          ? check(
              `${rect('.landing-faq-list')}.top >= ${rect('.landing-faq-intro')}.bottom`,
              'phone: heading above the list',
            )
          : check(
              `${rect('.landing-faq-intro')}.right < ${rect('.landing-faq-list')}.left`,
              'desktop: heading beside the list',
            ),
      ]
    },
  },
  {
    name: 'final cta',
    checks: ({ locale, phone }) => {
      const { cta } = copy[locale]
      const copyBox = $('.landing-cta-copy')
      const actions = $('.landing-cta-actions')
      return [
        check(
          `${text('#landing-cta-title')} === ${JSON.stringify(cta.title)} && ${text('.landing-cta-line')} === ${JSON.stringify(cta.line)}`,
          'title and line',
        ),
        check(
          `${text('.landing-cta-start')} === '${cta.start}' && ${href('.landing-cta-start')} === '${prefixOf(locale)}/signup'`,
          'the button goes to the planner in this locale',
        ),
        check(
          `${text('.landing-cta-login')} === '${cta.login}' && ${href('.landing-cta-login')} === '${prefixOf(locale)}/login'`,
          'the text link goes to /login in this locale',
        ),
        check(
          `[...document.querySelectorAll('.landing-cta .day-note-tape')].length === 2 && [...document.querySelectorAll('.landing-cta .day-note-tape')].every(tape => tape.getAttribute('aria-hidden') === 'true' && tape.getBoundingClientRect().bottom < ${rect('.landing-cta-start')}.top)`,
          'two decorative tapes, clear of the links',
        ),
        check(
          `getComputedStyle(${$('.landing-cta-title')}).fontVariationSettings.includes('"wdth" 75')`,
          'the title uses the condensed width',
        ),
        // offset* ignores the tilt, so these measure the layout itself.
        phone
          ? check(
              `${$('.landing-cta-start')}.offsetWidth === ${actions}.offsetWidth && ${actions}.offsetWidth === ${copyBox}.offsetWidth && ${actions}.offsetTop >= ${copyBox}.offsetTop + ${copyBox}.offsetHeight`,
              'phone: full-width button under the copy',
            )
          : check(
              `${actions}.offsetLeft >= ${copyBox}.offsetLeft + ${copyBox}.offsetWidth`,
              'desktop: links beside the copy',
            ),
        check(
          `${$('main#main')}.lastElementChild.matches('.landing-cta') && document.documentElement.scrollWidth <= innerWidth`,
          'last on the page, no horizontal scroll',
        ),
      ]
    },
  },
  {
    name: 'final cta motion',
    checks: ({ phone }) => {
      const note = $('.landing-cta-note')
      const tapes = `[...${note}.querySelectorAll('.day-note-tape')]`
      return [
        // FAQ keyboard interaction can already bring this one-shot animation into view.
        ['eval', 'scrollTo(0, 0); true'],
        ['reload'],
        settled,
        check(
          `!${note}.hasAttribute('data-inview') && getComputedStyle(${note}).opacity === '0'`,
          'off screen: the note waits',
        ),
        // The last thing on the page: it must trigger at the deepest scroll.
        ['eval', 'scrollTo(0, document.documentElement.scrollHeight); true'],
        wait(`${note}.hasAttribute('data-inview')`),
        check(
          `getComputedStyle(${note}).animationName === 'landing-cta-pin' && JSON.stringify(${tapes}.map(tape => [getComputedStyle(tape).animationName, Math.round(parseFloat(getComputedStyle(tape).animationDelay) * 1000)])) === '[["landing-cta-tape",450],["landing-cta-tape",490]]'`,
          'note first, then the tapes 40ms apart',
        ),
        check(
          `[...${note}.querySelectorAll('*')].every(node => getComputedStyle(node).animationName === 'none' || node.matches('.day-note-tape'))`,
          'the button does not animate',
        ),
        wait(`${note}.getAnimations({ subtree: true }).length === 0`),
        check(
          `getComputedStyle(${note}).opacity === '1' && getComputedStyle(${note}).transform === 'none' && getComputedStyle(${note}).rotate === '${phone ? '-1.5deg' : '-1.2deg'}' && ${tapes}.every(tape => getComputedStyle(tape).scale === 'none')`,
          'the note rests at its drawn tilt, tapes full length',
        ),
        ['eval', `scrollTo(0, 0); scrollTo(0, document.documentElement.scrollHeight); true`],
        check(
          `${note}.getAnimations({ subtree: true }).length === 0`,
          'scrolling back does not play it again',
        ),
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
      // A section may have scrolled; the sticky header must be at the top.
      ['eval', 'scrollTo(0, 0); true'],
      [
        'screenshot',
        '--full',
        // Absolute: the browser daemon may not share this working directory.
        `${process.cwd()}/e2e/artifacts/landing/${viewport.label}-${locale}.png`,
      ],
    ])
  }
}

const sectionChecks = (name, context) =>
  sections.find((section) => section.name === name).checks(context)
for (const { width, phone, names } of [
  { width: 375, phone: true, names: ['hero', 'how it works'] },
  { width: 320, phone: true, names: ['shell', 'header', 'hero', 'how it works'] },
  { width: 1280, phone: false, names: ['hero'] },
  { width: 1200, phone: false, names: ['hero'] },
]) {
  for (const locale of ['en', 'es']) {
    await scenario(`responsive ${width} ${locale}: ${names.join(', ')}`, [
      ['set', 'viewport', String(width), '850'],
      ['open', `${base}${prefixOf(locale) || '/'}`],
      settled,
      ...names.flatMap((name) => sectionChecks(name, { locale, phone })),
    ])
  }
}

// Paused frames of the hero deal-in, for review against Paper's moment 1.
for (const ms of [160, 380, 560, 820]) {
  await scenario(`hero deal-in frame at ${ms}ms`, [
    ['set', 'viewport', '1440', '900'],
    ['open', `${base}/`],
    [
      'eval',
      `document.getAnimations().filter(a => a.timeline === document.timeline).forEach(a => { a.pause(); a.currentTime = ${ms} }); true`,
    ],
    [
      'screenshot',
      `${process.cwd()}/e2e/artifacts/landing/hero-motion-${ms}.png`,
    ],
  ])
}

// Paused frames of the tagline letters, for review against Paper's moment 2.
for (const [width, height, ms] of [
  [1440, 900, 120],
  [1440, 900, 560],
  [1440, 900, 1400],
  [390, 844, 1400],
]) {
  await scenario(`tagline frame at ${ms}ms, ${width} wide`, [
    ['set', 'viewport', String(width), String(height)],
    ['open', `${base}/es`],
    settled,
    // Restart (the browser may restore a scroll that already played it), then
    // pause in the same go, so no letter has finished before the pause.
    [
      'eval',
      `const tag = ${$('.landing-tagline')}; tag.scrollIntoView({ block: 'center' }); tag.removeAttribute('data-inview'); getComputedStyle(tag.querySelector('.landing-tagline-letter')).opacity; tag.setAttribute('data-inview', ''); document.getAnimations().filter(a => a.timeline === document.timeline).forEach(a => { a.pause(); a.currentTime = ${ms} }); true`,
    ],
    [
      'screenshot',
      `${process.cwd()}/e2e/artifacts/landing/tagline-motion-${width}-${ms}.png`,
    ],
  ])
}

// Paused frames of the stickers, for review against Paper's moment 4.
for (const [width, height, ms] of [
  [1440, 900, 200],
  [1440, 900, 360],
  [1440, 900, 1000],
  [390, 844, 360],
]) {
  await scenario(`what you get frame at ${ms}ms, ${width} wide`, [
    ['set', 'viewport', String(width), String(height)],
    ['open', `${base}/es`],
    settled,
    // Restart, then pause in the same go (see the tagline frames).
    [
      'eval',
      `const list = ${$('.landing-features-list')}; list.scrollIntoView({ block: 'center' }); list.removeAttribute('data-inview'); getComputedStyle(list.querySelector('.landing-features-tile')).opacity; list.setAttribute('data-inview', ''); document.getAnimations().filter(a => a.timeline === document.timeline).forEach(a => { a.pause(); a.currentTime = ${ms} }); true`,
    ],
    [
      'screenshot',
      `${process.cwd()}/e2e/artifacts/landing/features-motion-${width}-${ms}.png`,
    ],
  ])
}

// Paused frames of the final note, for review against Paper's moment 5.
for (const [width, height, ms] of [
  [1440, 900, 120],
  [1440, 900, 320],
  [1440, 900, 470],
  [1440, 900, 900],
  [390, 844, 320],
]) {
  await scenario(`final cta frame at ${ms}ms, ${width} wide`, [
    ['set', 'viewport', String(width), String(height)],
    ['open', `${base}/es`],
    settled,
    // Restart, then pause in the same go (see the tagline frames).
    [
      'eval',
      `const note = ${$('.landing-cta-note')}; scrollTo(0, document.documentElement.scrollHeight); note.removeAttribute('data-inview'); getComputedStyle(note).opacity; note.setAttribute('data-inview', ''); document.getAnimations().filter(a => a.timeline === document.timeline).forEach(a => { a.pause(); a.currentTime = ${ms} }); true`,
    ],
    [
      'screenshot',
      `${process.cwd()}/e2e/artifacts/landing/cta-motion-${width}-${ms}.png`,
    ],
  ])
}

await scenario('how it works: no stack on a short desktop window', [
  ['set', 'viewport', '1440', '700'],
  ['open', `${base}/`],
  settled,
  check(
    `[...document.querySelectorAll('.landing-how-step')].every(step => getComputedStyle(step).position === 'static' && getComputedStyle(step).animationName === 'none')`,
    'under 45rem tall: the plain list',
  ),
])

// Frames of the step stack at three scroll positions (desktop, es).
for (const [name, target] of [
  ['step-1', 'flow[0] - 120'],
  ['step-2', 'flow[1] - 132 + 40'],
  ['step-3', 'flow[2] - 144 + 20'],
]) {
  await scenario(`how it works frame: ${name} docked`, [
    ['set', 'viewport', '1440', '900'],
    ['open', `${base}/es`],
    settled,
    [
      'eval',
      `scrollTo(0, 0); const flow = [...document.querySelectorAll('.landing-how-step')].map(step => step.offsetTop + (step.offsetParent ? step.offsetParent.getBoundingClientRect().top + scrollY : 0)); scrollTo(0, ${target}); true`,
    ],
    ['wait', '300'],
    [
      'screenshot',
      `${process.cwd()}/e2e/artifacts/landing/how-motion-${name}.png`,
    ],
  ])
}

await scenario('How it works header link lands below the header', [
  ['set', 'viewport', '1440', '900'],
  ['open', `${base}/es`],
  settled,
  ['click', '.header-sections a[href="#how-it-works"]'],
  wait(
    `location.pathname === '/es' && location.hash === '#how-it-works' && ${rect('.landing-how-eyebrow')}.top >= ${rect('.site-header')}.bottom`,
  ),
])

await scenario('the header language link switches between English and Spanish', [
  ['set', 'viewport', '320', '740'],
  ['open', `${base}/`],
  settled,
  ['click', languageLink],
  wait(`location.pathname === '/es' && document.documentElement.lang === 'es'`),
  ['click', languageLink],
  wait(`location.pathname === '/' && document.documentElement.lang === 'en'`),
])

await scenario('header signup keeps /es and opens the signup page', [
  ['set', 'viewport', '390', '844'],
  ['open', `${base}/es`],
  settled,
  ['click', '.header-signup'],
  wait(`location.pathname === '/es/signup'`),
  check(
    `!${$('.site-header')} && ${href('.site-footer a[hreflang]')} === '/signup'`,
    'signup has no site header and keeps its footer language link',
  ),
])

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
    `!${$('.header-login')} && !${$('.header-signup')} && ${shown(languageLink)} && ${href(languageLink)} === '/es'`,
    'account and language controls without sign-up buttons',
  ),
  ['eval', `sessionStorage.removeItem('landing:signedIn'); true`],
])

for (const [selector, path] of [
  ['.landing-cta-start', '/es/signup'],
  ['.landing-cta-login', '/es/login'],
]) {
  await scenario(`final CTA keeps /es: ${path}`, [
    ['set', 'viewport', '390', '844'],
    ['open', `${base}/es`],
    settled,
    ['eval', 'scrollTo(0, document.documentElement.scrollHeight); true'],
    wait(`${$('.landing-cta-note')}.hasAttribute('data-inview') && ${$('.landing-cta-note')}.getAnimations({ subtree: true }).length === 0`),
    ['click', selector],
    wait(`location.pathname === '${path}'`),
  ])
}

// Last: the media setting stays on for the rest of the session.
await scenario('reduced motion: the hero fades, nothing moves', [
  ['set', 'media', 'reduced-motion'],
  ['set', 'viewport', '1440', '900'],
  ['open', `${base}/`],
  settled,
  check(
    `JSON.stringify(${heroAnimations}.map(a => a[1])) === '["landing-fade","landing-fade"]'`,
    'only two fades: copy and notes',
  ),
  check(
    `${heroAnimations}.every(a => a[3] === 200)`,
    'the fade lasts 200ms, not a zeroed token',
  ),
  check(
    `getComputedStyle(${$('.landing-hero-copy')}).opacity === '1' && getComputedStyle(${$('.landing-hero-notes')}).opacity === '1'`,
    'hero ends visible',
  ),
  ['eval', `${$('.landing-tagline')}.scrollIntoView({ block: 'center' }); true`],
  wait(`${$('.landing-tagline')}.hasAttribute('data-inview')`),
  check(
    `${$('.landing-tagline')}.getAnimations({ subtree: true }).every(a => a.animationName === 'landing-fade') && [...document.querySelectorAll('.landing-tagline-letter')].every(letter => getComputedStyle(letter).animationName === 'none')`,
    'tagline: one fade, no letter moves',
  ),
  wait(`${$('.landing-tagline')}.getAnimations().length === 0`),
  check(
    `getComputedStyle(${$('.landing-tagline')}).opacity === '1'`,
    'tagline ends visible',
  ),
  ['eval', `${$('.landing-features-list')}.scrollIntoView({ block: 'center' }); true`],
  wait(`${$('.landing-features-list')}.hasAttribute('data-inview')`),
  check(
    `${$('.landing-features-list')}.getAnimations({ subtree: true }).every(a => a.animationName === 'landing-fade') && [...document.querySelectorAll('.landing-features-tile, .landing-features-text')].every(node => getComputedStyle(node).animationName === 'none')`,
    'what you get: one fade, no row or sticker moves',
  ),
  wait(`${$('.landing-features-list')}.getAnimations().length === 0`),
  check(
    `getComputedStyle(${$('.landing-features-list')}).opacity === '1'`,
    'what you get ends visible',
  ),
  ['eval', 'scrollTo(0, document.documentElement.scrollHeight); true'],
  wait(`${$('.landing-cta-note')}.hasAttribute('data-inview')`),
  check(
    `JSON.stringify(${$('.landing-cta-note')}.getAnimations({ subtree: true }).map(a => a.animationName)) === '["landing-fade"]'`,
    'final cta: one fade, no swing, no tape',
  ),
  check(
    `[...document.querySelectorAll('.landing-how-step')].every(step => getComputedStyle(step).position === 'static' && getComputedStyle(step).animationName === 'none')`,
    'how it works: no stack, no motion',
  ),
  wait(`${$('.landing-cta-note')}.getAnimations().length === 0`),
  check(
    `getComputedStyle(${$('.landing-cta-note')}).opacity === '1'`,
    'final cta ends visible',
  ),
])

if (failed) emit({ summary: `${failed} scenario(s) failed`, verdict: 'FAIL' })
