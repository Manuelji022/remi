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
// Scrolls the tagline line to a point of its view timeline's cover range:
// 0 as its top meets the bottom of the screen, 1 as its bottom leaves the top.
const scrollToCover = (progress) => [
  'eval',
  `(() => { const line = ${rect('.landing-tagline-line')}, top = line.top + scrollY; scrollTo(0, top - innerHeight + ${progress} * (innerHeight + line.height)); return true })()`,
]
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
      sectionsLabel: 'Sections',
      sections: ['How it works', 'What you get', 'Questions'],
    },
    hero: {
      title: 'What’s for dinner? Already sorted.',
      lede: 'Jot down the dishes you already cook.',
      sundayDinner: 'Lentils',
      today: 'Thu 4',
    },
    tagline: 'One less thing to think about.',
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
    install: {
      intro: ['Install the app', 'Remi, one tap from your home screen.'],
      tabs: ['iPhone', 'Android', 'Computer'],
      steps: {
        iphone: ['Open Remi in Safari', 'Tap Share', 'Tap “Add to Home Screen”', 'Tap “Add”'],
        android: ['Open Remi in Chrome', 'Tap the menu', 'Tap “Add to Home screen”', 'Tap “Install”'],
        computer: ['Open Remi in Chrome or Edge', 'Click the install icon', 'Click “Install”'],
      },
      now: 'Install Remi',
      done: 'Remi is already installed on this device.',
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
      sectionsLabel: 'Secciones',
      sections: ['Cómo funciona', 'Qué incluye', 'Preguntas'],
    },
    hero: {
      title: '¿Qué comemos hoy? Ya está pensado.',
      lede: 'Apunta los platos que ya cocinas.',
      sundayDinner: 'Lentejas',
      today: 'Jue 4',
    },
    tagline: 'Una cosa menos en la que pensar.',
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
    install: {
      intro: ['Instala la app', 'Remi, a un toque desde tu pantalla de inicio.'],
      tabs: ['iPhone', 'Android', 'Ordenador'],
      steps: {
        iphone: ['Abre Remi en Safari', 'Toca Compartir', 'Toca «Añadir a pantalla de inicio»', 'Toca «Añadir»'],
        android: ['Abre Remi en Chrome', 'Toca el menú', 'Toca «Añadir a pantalla de inicio»', 'Toca «Instalar»'],
        computer: ['Abre Remi en Chrome o Edge', 'Haz clic en el icono de instalar', 'Haz clic en «Instalar»'],
      },
      now: 'Instalar Remi',
      done: 'Remi ya está instalada en este dispositivo.',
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
// An icon can be seen only if it is rendered and not faded out.
const faqIconSeen = `icon => icon.checkVisibility() && getComputedStyle(icon).opacity === '1'`
const faqSettled = wait(
  `${$('.landing-faq')}.getAnimations({ subtree: true }).length === 0`,
)
// Open state, answer visibility and the one icon shown must agree, at rest.
const faqState = (open) => [
  faqSettled,
  check(
    `${faqItems}.every((item, i) => { const expected = ${JSON.stringify(open)}.includes(i + 1), seen = ${faqIconSeen}, plus = item.querySelector('.landing-faq-plus'), minus = item.querySelector('.landing-faq-minus'); return item.open === expected && item.querySelector('.landing-faq-answer').checkVisibility() === expected && seen(minus) === expected && seen(plus) !== expected && getComputedStyle(expected ? plus : minus).opacity === '0' })`,
    `FAQ items open: ${open.join(', ') || 'none'}`,
  ),
]
// Toggles the second question and checks what that starts. `transitions` are
// the `property duration` pairs of the question and icons; getAnimations leaves
// out `::details-content`, so `answer` is its computed [properties, durations,
// height, opacity] in the same task: a start value means it is still on its way.
const faqToggle = (transitions, answer, message) => [
  check(
    `(item => { item.querySelector('summary').click(); const style = getComputedStyle(item, '::details-content'), found = { transitions: item.getAnimations({ subtree: true }).filter(a => !a.effect.pseudoElement).map(a => a.transitionProperty + ' ' + Math.round(a.effect.getTiming().duration)).sort(), answer: [style.transitionProperty, style.transitionDuration, style.blockSize === '0px' ? 'closed' : 'tall', style.opacity] }; if (JSON.stringify(found) !== ${JSON.stringify(JSON.stringify({ transitions: [...transitions].sort(), answer }))}) throw new Error(${JSON.stringify(message)} + ': ' + JSON.stringify(found)); return true })(${faqItems}[1])`,
    message,
  ),
]
const faqAnswerProperties = 'block-size, opacity, content-visibility'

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
          `!${$('.header-signup')} && document.querySelectorAll('.header-auth .button:not(.language-link)').length === 1`,
          'the landing header has a single account button: Log in',
        ),
        check(
          `${shown('.header-login')} && ${rect('.header-auth')}.right <= innerWidth && ${rect('.header-logo')}.right <= ${rect('.header-auth')}.left`,
          'Log in fits alongside the logo and language link',
        ),
        check(
          `(nav => nav?.getAttribute('aria-label') === ${JSON.stringify(nav.sectionsLabel)} && [...document.querySelectorAll('.site-header nav.header-sections a')].map(link => link.textContent.trim() + '>' + (link.pathname === location.pathname ? link.hash : link.getAttribute('href'))).join('|') === ${JSON.stringify(nav.sections.map((label, i) => `${label}>#${['how-it-works', 'what-you-get', 'faq'][i]}`).join('|'))})(${$('.site-header nav.header-sections')})`,
          'section links: named nav, translated, in-page hrefs',
        ),
        check(
          `[...document.querySelectorAll('.site-header nav.header-sections a')].every(link => document.getElementById(link.hash.slice(1))?.matches('main#main > section'))`,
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
          `${text('h1')} === ${JSON.stringify(hero.title)} && !${$('.landing-hero-eyebrow')}`,
          'title, and no eyebrow above it',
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
      const line = '.landing-tagline-line'
      const lines = `Math.round(${rect(line)}.height / parseFloat(getComputedStyle(${$(line)}).lineHeight))`
      const words = `[...${$(line)}.querySelectorAll('.landing-tagline-word')]`
      return [
        check(
          `${text('.landing-tagline-said')} === ${JSON.stringify(tagline)}`,
          'the footer line, read as one sentence',
        ),
        check(
          `${words}.every(word => word.closest('[aria-hidden="true"]')) && ${words}.map(word => word.textContent).join(' ') === ${JSON.stringify(tagline)}`,
          'words spell the line, hidden from assistive tech',
        ),
        check(
          `${$(line)}.textContent.slice(${JSON.stringify(tagline)}.length) === ${JSON.stringify(tagline)}`,
          'words keep their spaces',
        ),
        phone
          ? check(`${lines} >= 2 && ${lines} <= 4`, 'phone: two to four lines')
          : check(`${lines} === 2`, 'desktop: two balanced lines'),
      ]
    },
  },
  {
    name: 'tagline motion',
    checks: () => {
      const words = `[...document.querySelectorAll('.landing-tagline-word')]`
      const opacities = `${words}.map(word => parseFloat(getComputedStyle(word).opacity))`
      return [
        ['eval', 'scrollTo(0, 0); true'],
        check(
          `${opacities}.every(opacity => opacity === 0)`,
          'below the fold: words waiting',
        ),
        check(
          `${words}.every(word => getComputedStyle(word).animationTimeline === '--tagline' && getComputedStyle(word).animationName === 'landing-tagline-word') && ${words}.map(word => parseFloat(getComputedStyle(word).animationRangeStart.replace('cover', ''))).every((start, i, all) => i === 0 || start > all[i - 1])`,
          'words run on the line’s view timeline, each starting later than the one before',
        ),
        // Just over a quarter of the way in, the line low on screen: the first words are
        // up, the last still waits, so it has not all played before you
        // arrive.
        scrollToCover(0.28),
        wait(
          `(o => o[0] === 1 && o[o.length - 1] === 0)(${opacities})`,
        ),
        check(
          `${opacities}.every((opacity, i, all) => i === 0 || opacity <= all[i - 1])`,
          'mid-scroll: revealed left to right',
        ),
        // The line just above the middle: every word rests in place, sharp.
        scrollToCover(0.55),
        wait(
          `${words}.every(word => { const style = getComputedStyle(word); return style.opacity === '1' && ['none', '0px'].includes(style.translate) && ['none', 'blur(0px)'].includes(style.filter) })`,
        ),
        // Back up: it follows the scroll both ways.
        scrollToCover(0.05),
        wait(`${opacities}.every(opacity => opacity === 0)`),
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
      // Below the header (80 on phone, 120 on desktop), raised so the tallest
      // stuck card still ends 16 above the bottom of the screen.
      const stick = phone ? 80 : 120
      const tops = `(() => { const base = Math.min(${stick}, innerHeight - Math.max(...${steps}.map((step, i) => step.offsetHeight + i * 12)) - 16); return [0, 1, 2].map(i => base + i * 12) })()`
      return [
        ['eval', `scrollTo(0, 0); window.__flow = ${flow}; window.__tops = ${tops}; true`],
        check(
          `${steps}.every((step, i) => getComputedStyle(step).position === 'sticky' && getComputedStyle(step).top === window.__tops[i] + 'px') && window.__tops[0] === ${stick}`,
          `steps stick ${stick} from the top, 12 lower each`,
        ),
        // Step 2 has docked: step 1 is covered and shrunk, step 2 settled.
        ['eval', `scrollTo(0, window.__flow[1] - window.__tops[1] + 40); true`],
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
        ['eval', `scrollTo(0, window.__flow[2] - window.__tops[2] + 20); true`],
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
          `${$(root)}?.previousElementSibling && ${$(root)}.nextElementSibling?.id === 'install' && Boolean(${$('.landing-tagline')}.compareDocumentPosition(${$(root)}) & Node.DOCUMENT_POSITION_FOLLOWING)`,
          '#what-you-get sits after the tagline, before Install the app',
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
    name: 'install',
    checks: ({ locale }) => {
      const { install } = copy[locale]
      const tab = (key) => `#landing-install-tab-${key}`
      const panel = (key) => `#landing-install-panel-${key}`
      const keys = ['iphone', 'android', 'computer']
      const visiblePanels = `[...document.querySelectorAll('.landing-install-panel')].filter(node => !node.hidden && node.checkVisibility())`
      // Only the selected tab's panel shows, and the tab controls it.
      const showing = (key) =>
        `${visiblePanels}.length === 1 && ${visiblePanels}[0].id === 'landing-install-panel-${key}' && ${$(tab(key))}.getAttribute('aria-selected') === 'true' && document.querySelectorAll('.landing-install [role=tab][aria-selected=true]').length === 1`
      const pressOn = (key, name) => [
        'eval',
        `(() => { const node = ${$(`#landing-install-tab-${key}`)}; node.focus(); node.dispatchEvent(new KeyboardEvent('keydown', { key: '${name}', bubbles: true })); return true })()`,
      ]
      return [
        check(
          `${$('#what-you-get')}?.nextElementSibling?.id === 'install' && ${$('#install')}.nextElementSibling?.matches('.landing-statement')`,
          'install sits between What you get and the statement',
        ),
        check(
          `${$('#install')}.getAttribute('aria-labelledby') === 'landing-install-title' && ${text('#landing-install-title')} === ${JSON.stringify(install.intro[1])} && ${$('#landing-install-title')}.tagName === 'H2' && ${text('.landing-install-eyebrow')} === ${JSON.stringify(install.intro[0])}`,
          'named by its h2, eyebrow translated',
        ),
        check(
          `[...document.querySelectorAll('.landing-install [role=tablist] [role=tab]')].map(node => node.textContent.trim()).join('|') === ${JSON.stringify(install.tabs.join('|'))}`,
          'a tablist of iPhone, Android, Computer',
        ),
        check(
          `${keys.map((key) => `${$(tab(key))}.getAttribute('aria-controls') === '${panel(key).slice(1)}' && ${$(panel(key))}.getAttribute('role') === 'tabpanel'`).join(' && ')}`,
          'each tab controls its panel',
        ),
        check(
          `${keys.map((key) => `[...document.querySelectorAll('${panel(key)} > ol > li h3')].map(node => node.textContent.trim()).join('|') === ${JSON.stringify(install.steps[key].join('|'))}`).join(' && ')}`,
          'each platform is one ordered list of its steps, translated',
        ),
        check(
          `[...document.querySelectorAll('.landing-install-key, .landing-install-number')].every(node => node.getAttribute('aria-hidden') === 'true' && !node.querySelector('a, button, input, [tabindex]'))`,
          'drawn numbers and button glyphs are hidden from screen readers',
        ),
        // Headless Chrome on Linux: no iPhone or Android in the user agent.
        check(showing('computer'), 'a computer visitor lands on the computer steps'),
        ['eval', `${$(tab('iphone'))}.click(); true`],
        check(showing('iphone'), 'clicking iPhone shows only the iPhone steps'),
        pressOn('iphone', 'ArrowRight'),
        check(
          `${showing('android')} && document.activeElement === ${$(tab('android'))}`,
          'ArrowRight moves to Android',
        ),
        pressOn('android', 'End'),
        check(showing('computer'), 'End moves to the last tab'),
        check(
          `(() => { const tabs = [...document.querySelectorAll('.landing-install [role=tab]')], section = ${rect('#install')}; return new Set(tabs.map(node => Math.round(node.getBoundingClientRect().top))).size === 1 && tabs.every(node => node.getBoundingClientRect().right <= section.right) })()`,
          'tabs stay on one line inside the board',
        ),
        check(
          `!${$('.landing-install-now')} || ${text('.landing-install-now .button')} === ${JSON.stringify(install.now)}`,
          'no install button unless the browser offered its prompt',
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
        ...faqState([1]),
        ['click', faqSummary(2)],
        ...faqState([1, 2]),
        ['click', faqSummary(2)],
        ...faqState([1]),
        ['click', faqSummary(1)],
        ...faqState([]),
        ['focus', faqSummary(1)],
        ['press', 'Enter'],
        ...faqState([1]),
        ['press', 'Tab'],
        check(
          `document.activeElement === ${$(faqSummary(2))}`,
          'Tab reaches the next question',
        ),
        ['eval', 'document.activeElement.blur(); true'],
        ...faqToggle(
          ['opacity 200', 'opacity 200', 'padding-bottom 200', 'rotate 200'],
          [faqAnswerProperties, '0.2s', 'closed', '0'],
          'opening: height, fade and icons over 200ms',
        ),
        ...faqState([1, 2]),
        ...faqToggle(
          ['opacity 200', 'opacity 200', 'padding-bottom 150', 'rotate 200'],
          [faqAnswerProperties, '0.15s, 0.15s, 0.15s', 'tall', '1'],
          'closing: the answer leaves over 150ms',
        ),
        ...faqState([1]),
        ['set', 'media', 'light', 'reduced-motion'],
        ...faqToggle(
          ['opacity 200', 'opacity 200'],
          ['opacity', '0.2s', 'tall', '0'],
          'reduced motion, opening: full height at once, fades only',
        ),
        ...faqState([1, 2]),
        ...faqToggle(
          ['opacity 200', 'opacity 200'],
          [faqAnswerProperties, '0s, 0s, 0s', 'closed', '0'],
          'reduced motion, closing: the answer goes at once, the icons fade',
        ),
        ...faqState([1]),
        ['set', 'media', 'light'],
        check(
          `${faqItems}.every(item => { const icon = [...item.querySelectorAll('summary .icon')].find(${faqIconSeen}).getBoundingClientRect(); return Math.round(icon.width) === 20 && icon.right <= innerWidth })`,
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
          `getComputedStyle(${note}).opacity === '1' && getComputedStyle(${note}).transform === 'none' && getComputedStyle(${note}).rotate === '${phone ? '-1.5deg' : '-1.2deg'}' && ${tapes}.every(tape => getComputedStyle(tape).clipPath === 'none')`,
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
  { width: 320, phone: true, names: ['shell', 'header', 'hero', 'how it works', 'install'] },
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

// Frames of the tagline words along the scroll, for review of the reveal.
for (const [width, height, progress] of [
  [1440, 900, 0.15],
  [1440, 900, 0.25],
  [1440, 900, 0.35],
  [1440, 900, 0.5],
  [390, 844, 0.3],
]) {
  const percent = Math.round(progress * 100)
  await scenario(`tagline frame at ${percent}% scrolled, ${width} wide`, [
    ['set', 'viewport', String(width), String(height)],
    ['open', `${base}/es`],
    settled,
    scrollToCover(progress),
    // Two frames, so the scroll timeline has caught up with the scroll.
    [
      'eval',
      'new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve(true))))',
    ],
    [
      'screenshot',
      `${process.cwd()}/e2e/artifacts/landing/tagline-motion-${width}-${percent}.png`,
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

// Screens the cards do not fit under the header: a short desktop window, a
// 1440 x 900 screen at 125% zoom (tablet layout) and a small phone. The stack
// stays on and every card docks with its text on screen.
for (const [width, height] of [
  [1440, 700],
  [1152, 720],
  [375, 667],
]) {
  await scenario(`how it works: the stack fits ${width} x ${height}`, [
    ['set', 'viewport', String(width), String(height)],
    ['open', `${base}/`],
    settled,
    [
      'eval',
      `scrollTo(0, 0); window.__steps = [...document.querySelectorAll('.landing-how-step')]; window.__flow = window.__steps.map(step => step.getBoundingClientRect().top + scrollY); true`,
    ],
    check(
      `window.__steps.every(step => getComputedStyle(step).position === 'sticky' && getComputedStyle(step).animationName !== 'none')`,
      'sticky steps with their motion',
    ),
    ...[0, 1, 2].flatMap((i) => [
      [
        'eval',
        `scrollTo(0, window.__flow[${i}] - parseFloat(getComputedStyle(window.__steps[${i}]).top) + 40); true`,
      ],
      wait(
        `(() => { const text = window.__steps[${i}].querySelector('.landing-how-text').getBoundingClientRect(); return text.bottom <= innerHeight && text.top >= ${rect('.site-header')}.bottom })()`,
      ),
    ]),
    [
      'screenshot',
      `${process.cwd()}/e2e/artifacts/landing/how-motion-${width}x${height}.png`,
    ],
  ])
}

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
  ['click', '.header-sections a[href$="#how-it-works"]'],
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
    'account and language controls without the Log in button',
  ),
  ['eval', `sessionStorage.removeItem('landing:signedIn'); true`],
])

// The planner side (hidden there, opens signed in) is in the real stack:
// e2e/real-stack/header-session-state.scenario.js.
for (const [locale, path, label] of [
  ['en', '/', 'Weekly menu'],
  ['es', '/es', 'Menú semanal'],
]) {
  await scenario(`header Weekly menu link, ${locale}: signed in only, fits at 320`, [
    ['set', 'viewport', '320', '740'],
    ['open', `${base}${path}`],
    settled,
    check(`!${$('.header-planner')}`, 'no planner link signed out'),
    ['eval', `sessionStorage.setItem('landing:signedIn', 'true'); true`],
    ['open', `${base}${path}`],
    wait(`${$('.header-avatar')}`),
    check(
      `${$('.header-planner')}.tagName === 'A' && ${href('.header-planner')} === '${locale === 'es' ? '/es' : ''}/weekly-menu-planner' && ${text('.header-planner')} === '${label}'`,
      'a localized link to the planner',
    ),
    check(
      `${$('.header-planner')}.nextElementSibling === ${$('.header-avatar')}`,
      'just before the avatar',
    ),
    check(
      `document.documentElement.scrollWidth <= innerWidth && ${rect('.header-inner')}.height <= 56 && ${rect('.header-planner')}.right <= ${rect('.header-avatar')}.left && ${rect('.header-logo')}.right <= ${rect(languageLink)}.left`,
      'header fits on one line without overlap',
    ),
    ['screenshot', `e2e/artifacts/landing/header-planner-${locale}-320.png`],
    ['eval', `sessionStorage.removeItem('landing:signedIn'); true`],
  ])
}

// The server only sees whether a session cookie is present (any value), so a
// synthetic cookie is enough for the server-drawn header.
const serverHeader = (path) =>
  `fetch(${JSON.stringify(path)}).then(async response => { const page = new DOMParser().parseFromString(await response.text(), 'text/html'), auth = page.querySelector('.header-auth'); return { vary: response.headers.get('vary') ?? '', pending: auth?.getAttribute('data-pending') ?? null, link: page.querySelector('.header-planner')?.getAttribute('href') ?? null, login: Boolean(page.querySelector('.header-login')) } })`
const checkAsync = (condition, message) => [
  'eval',
  `(async () => { if (!(${condition})) throw new Error(${JSON.stringify(message)}); return true })()`,
]
const expectServerHeader = (path, expected, message) =>
  checkAsync(
    `await ${serverHeader(path)}.then(got => ${JSON.stringify(expected)}.every(([key, value]) => key === 'vary' ? /cookie/i.test(got.vary) : got[key] === value))`,
    message,
  )
// Layout shifts so far whose moved node is in the header.
// Buffered entries arrive asynchronously, and the callback never runs when
// there are none, so collect for a moment and then stop.
const headerShifts = `new Promise(resolve => { const entries = [], observer = new PerformanceObserver(list => entries.push(...list.getEntries())); observer.observe({ type: 'layout-shift', buffered: true }); setTimeout(() => { entries.push(...observer.takeRecords()); observer.disconnect(); resolve(entries.flatMap(entry => entry.sources.filter(source => source.node?.closest?.('.site-header')).map(source => source.node.className || source.node.nodeName))) }, 500) })`

await scenario('server-drawn header: signed-out shape without a session cookie', [
  ['cookies', 'clear'],
  ['open', `${base}/`],
  settled,
  expectServerHeader('/', [['vary'], ['pending', null], ['link', null], ['login', false]], 'pending, no link, no avatar reserved, varies on Cookie'),
])

for (const [locale, path, width] of [
  ['en', '/', '320'],
  ['es', '/es', '1440'],
]) {
  await scenario(`with a session cookie, ${locale} ${width}: header drawn signed in, nothing in it moves`, [
    ['set', 'viewport', width, '900'],
    ['cookies', 'set', 'better-auth.session_token', 'synthetic', '--url', base, '--httpOnly'],
    ['eval', `sessionStorage.setItem('landing:signedIn', 'true'); true`],
    expectServerHeader(path, [['vary'], ['pending', 'avatar'], ['link', `${locale === 'es' ? '/es' : ''}/weekly-menu-planner`], ['login', false]], 'server draws the link and reserves the avatar'),
    ['open', `${base}${path}`],
    wait(`${$('.header-avatar')}`),
    settled,
    checkAsync(`await ${headerShifts}.then(nodes => nodes.length === 0)`, 'no layout shift inside the header'),
    ['eval', `sessionStorage.removeItem('landing:signedIn'); true`],
    ['cookies', 'clear'],
  ])
}

await scenario('with a session cookie, other public pages draw the signed-in shape', [
  ['cookies', 'set', 'better-auth.session_token', 'synthetic', '--url', base, '--httpOnly'],
  // The planner itself (which never shows the link) is checked in the real
  // stack: here the database points nowhere.
  expectServerHeader('/no-such-page', [['pending', 'avatar'], ['link', '/weekly-menu-planner']], 'other public pages draw the signed-in shape too'),
  ['cookies', 'clear'],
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

// Install: the browser's own prompt, stubbed (headless Chrome may never offer
// it), the manifest it depends on, and one picture per platform for review.
// Element screenshots come out blank here, so the section is scrolled to just
// under the sticky header and the screen is captured.
const showInstall = [
  'eval',
  `(() => { scrollTo(0, ${rect('#install')}.top + scrollY - ${rect('.site-header')}.bottom - 16); return true })()`,
]
const offerPrompt = [
  'eval',
  `(() => { const event = new Event('beforeinstallprompt', { cancelable: true }); event.prompt = () => { window.__installPrompted = true; return Promise.resolve() }; event.userChoice = Promise.resolve({ outcome: 'accepted' }); dispatchEvent(event); return true })()`,
]
for (const locale of ['en', 'es']) {
  const { install } = copy[locale]
  await scenario(`install ${locale}: one-tap button when the browser offers it`, [
    ['set', 'viewport', '1440', '900'],
    ['open', `${base}${prefixOf(locale) || '/'}`],
    settled,
    offerPrompt,
    wait(`${$('.landing-install-now .button')}`),
    check(
      `${text('.landing-install-now .button')} === ${JSON.stringify(install.now)}`,
      'the button is translated',
    ),
    showInstall,
    [
      'screenshot',
      `${process.cwd()}/e2e/artifacts/landing/install-prompt-${locale}.png`,
    ],
    ['eval', `${$('.landing-install-now .button')}.click(); true`],
    wait(`${$('.landing-install-done')}`),
    check(
      `window.__installPrompted === true && !${$('.landing-install-now')} && ${text('.landing-install-done')} === ${JSON.stringify(install.done)}`,
      'tapping opens the prompt, then the button gives way to "installed"',
    ),
  ])
}
await scenario('install: the manifest keeps Remi installable', [
  checkAsync(
    `await fetch('/manifest.json').then(response => response.json()).then(manifest => manifest.name && manifest.start_url === '/' && manifest.display === 'standalone' && ['192x192', '512x512'].every(size => manifest.icons.some(icon => icon.sizes === size)))`,
    'name, start URL, standalone and the 192 and 512 icons',
  ),
  checkAsync(
    `await Promise.all(['/logo192.png', '/logo512.png', '/apple-touch-icon.png'].map(path => fetch(path).then(response => response.ok && response.headers.get('content-type')?.startsWith('image/')))).then(results => results.every(Boolean))`,
    'the icons are served',
  ),
])
for (const { label, width, height } of [
  { label: 'desktop', width: 1440, height: 900 },
  // Tall enough for the whole board in one screen.
  { label: 'phone', width: 390, height: 1500 },
]) {
  for (const key of ['iphone', 'android', 'computer']) {
    await scenario(`install ${label} es: ${key} steps`, [
      ['set', 'viewport', String(width), String(height)],
      ['open', `${base}/es`],
      settled,
      ['eval', `${$(`#landing-install-tab-${key}`)}.click(); true`],
      showInstall,
      check(
        `!${$(`#landing-install-panel-${key}`)}.hidden && document.documentElement.scrollWidth <= innerWidth`,
        'panel shows, no sideways scroll',
      ),
      ['wait', '--fn', 'document.fonts.status === "loaded"'],
      [
        'screenshot',
        `${process.cwd()}/e2e/artifacts/landing/install-${label}-${key}.png`,
      ],
    ])
  }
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
    `${$('.landing-tagline')}.getAnimations({ subtree: true }).every(a => a.animationName === 'landing-fade') && [...document.querySelectorAll('.landing-tagline-word')].every(word => getComputedStyle(word).animationName === 'none')`,
    'tagline: one fade, no word moves',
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
