/* global browser, emit */
const base = 'http://127.0.0.1:3102'
const f = 'window.plannerBoardFixture'
const wait = condition => ['wait', '--fn', `Boolean(${condition})`]
const click = name => ['find', 'role', 'button', 'click', '--name', name, '--exact']
const ev = code => ['eval', `(async () => { ${code}; return true })()`]
const check = (condition, message) => ev(`if (!(${condition})) throw new Error(${JSON.stringify(message)})`)
const open = (fixtureScenario = 'ready', locale = '') => [
  ['open', `${base}${locale}/weekly-menu-planner?scenario=${fixtureScenario}`],
  wait(`${f} && document.querySelector('.planner-shell')`),
]
const savedBoard = () => wait(`document.querySelector('.planner-day-grid article h3')`)
const generateReady = () => wait(`[...document.querySelectorAll('dialog[open] button')].some(b => b.textContent === 'Generate menu' && !b.disabled)`)
const mondaySwap = '[aria-label$="Swap Monday dinner"]:not(:disabled)'
const mondaySwapReady = () => wait(`document.querySelector(${JSON.stringify(mondaySwap)})`)
let passed = 0, failed = 0
async function scenario(name, steps) {
  try {
    for (const step of steps) {
      const result = await browser({ args: step })
      if (!result.success) throw new Error(JSON.stringify(result.error ?? result.data))
    }
    passed++
    emit({ scenario: name, verdict: 'PASS' })
  } catch (error) {
    failed++
    emit({ scenario: name, verdict: 'FAIL', error: String(error) })
  }
}

await scenario('Plan week opens the schedule directly from a saved week', [
  ...open(), savedBoard(),
  check(`document.querySelectorAll('.planner-controls button').length===5`, 'header shows only week navigation, Plan week, Add recipes, and Shopping list'),
  click('Plan week'), generateReady(),
  check(`${f}.generationRequests.length===0 && ${f}.saveRequests.length===0`, 'dialog opening does not generate or save'),
])
await scenario('Sunday preview stays editable and saveable on Monday', [
  ...open('rollover'), savedBoard(), click('Plan week'), generateReady(), click('Generate menu'),
  mondaySwapReady(), ev(`${f}.advanceClock(120000)`),
  check(`new Date().getDay()===1`, 'controlled local Sunday to Monday'),
  ['click', mondaySwap], ['click', '[role="menu"]:popover-open [role="menuitemradio"]:last-of-type'],
  wait(`document.querySelector('.review-save:not(:disabled)')`),
  ['click', '.review-save'], wait(`${f}.saveRequests.length===1 && !document.querySelector('.planner-ai-preview')`),
])

// The fixture's today is a Wednesday, so Monday and Tuesday are past.
const pastToggle = `[...document.querySelectorAll('button')].find(b => /past days?$|días? pasados?$/.test(b.textContent.trim()))`
const shownDays = `[...document.querySelectorAll('article h3')].filter(h => h.checkVisibility()).map(h => h.getAttribute('aria-label').split(' ')[0]).join()`
const wholeWeek = 'Monday,Tuesday,Wednesday,Thursday,Friday,Saturday,Sunday'
const stacked = () => wait(`${pastToggle}?.getAttribute('aria-expanded')==='false' && ${shownDays}===${JSON.stringify(wholeWeek.slice(15))}`)
// Not exact: on the board the button's name also carries the range and count.
const showPast = ['find', 'role', 'button', 'click', '--name', 'Show 2 past days']
const allShown = () => wait(`${shownDays}===${JSON.stringify(wholeWeek)}`)
await scenario('current week stacks its past days behind a named disclosure', [
  ...open(), stacked(),
  check(`${pastToggle}.textContent.includes('Mon–Tue') && ${pastToggle}.textContent.includes('2 done') && ${pastToggle}.textContent.includes('Show 2 past days')`, 'stack names its range, count and action'),
  check(`(() => { const ids=${pastToggle}.getAttribute('aria-controls').split(' '); return ids.length===2 && ids.every(id => document.getElementById(id)?.hidden) })()`, 'it controls the two hidden days'),
  check(`document.querySelector('article[aria-current="date"] h3').getAttribute('aria-label')==='Wednesday 4'`, 'today stays on the board'),
])
await scenario('keyboard opens and closes the past days and keeps focus', [
  ...open(), stacked(), ev(`${pastToggle}.focus()`), ['press', 'Enter'], allShown(),
  check(`document.activeElement===${pastToggle} && ${pastToggle}.getAttribute('aria-expanded')==='true' && ${pastToggle}.textContent.includes('Hide past days')`, 'same button now hides them'),
  ['press', 'Space'], stacked(), check(`document.activeElement===${pastToggle}`, 'focus stays on the button'),
])
await scenario('past and next weeks are never stacked, and a reload stacks again', [
  ...open(), stacked(), showPast, allShown(),
  click('Previous week'), allShown(), check(`!${pastToggle}`, 'a week that is all past has no stack'),
  click('Next week'), savedBoard(), click('Next week'), allShown(), check(`!${pastToggle}`, 'a future week has no stack'),
  ['reload'], stacked(),
])
await scenario('an AI preview keeps every day on screen once some are past', [
  ...open(), savedBoard(), click('Plan week'), generateReady(), click('Generate menu'), mondaySwapReady(),
  // Tuesday of the previewed week, then any edit to render again.
  ev(`${f}.advanceClock(6*24*60*60*1000)`),
  ['click', mondaySwap],
  ['click', '[role="menu"]:popover-open [role="menuitemradio"]:last-of-type'],
  wait(`document.querySelector('.review-day[aria-current="date"] h3')?.textContent.startsWith('Tuesday')`),
  check(`document.querySelectorAll('.review-day').length===7 && [...document.querySelectorAll('.review-day')].every(day => day.checkVisibility()) && !${pastToggle}`, 'the preview lists all seven days without a stack'),
])
await scenario('phone shows a Show past days line with a 44px target', [
  ['set', 'viewport', '390', '844'], ...open(), stacked(),
  check(`${pastToggle}.innerText.trim()==='Show 2 past days' && ${pastToggle}.getBoundingClientRect().height>=44 && document.documentElement.scrollWidth<=390`, 'phone line is text only, tappable, without sideways scroll'),
  showPast, allShown(), click('Hide past days'), stacked(),
  ['set', 'viewport', '1440', '1200'],
])
await scenario('past days copy is singular on Tuesday and localized in Spanish', [
  ...open('ready', '/es'), wait(pastToggle),
  check(`${pastToggle}.textContent.includes('2 hechos') && ${pastToggle}.textContent.includes('Mostrar 2 días pasados')`, 'Spanish plural'),
  ...open(), stacked(), ev(`${f}.advanceClock(-24*60*60*1000)`), click('Previous week'), allShown(), click('Next week'), wait(pastToggle),
  check(`${pastToggle}.textContent.includes('1 done') && ${pastToggle}.textContent.trim().endsWith('Show 1 past day')`, 'English singular'),
])
const restHeading = `[...document.querySelectorAll('h2')].find(h => ['Rest of the week', 'Resto de la semana'].includes(h.textContent))`
await scenario('phone heads the days after today with Rest of the week', [
  ['set', 'viewport', '390', '844'], ...open(), wait(restHeading),
  check(`(() => { const top = el => el.getBoundingClientRect().top, day = name => document.querySelector('article h3[aria-label^="' + name + '"]'); return ${restHeading}.checkVisibility() && top(day('Wednesday')) < top(${restHeading}) && top(${restHeading}) < top(day('Thursday')) })()`, 'heading sits between today and tomorrow'),
  click('Next week'), allShown(), check(`!${restHeading}`, 'a week without today has no heading'),
  ...open('ready', '/es'), wait(restHeading), check(`${restHeading}.textContent==='Resto de la semana' && document.documentElement.scrollWidth<=390`, 'Spanish heading, no sideways scroll'),
  ['set', 'viewport', '1440', '1200'], check(`!${restHeading}.checkVisibility()`, 'the desktop board has no heading'),
])
await scenario('phone preview rows keep 44px swap buttons apart', [
  ['set', 'viewport', '390', '844'], ...open(), savedBoard(), click('Plan week'), generateReady(), click('Generate menu'), mondaySwapReady(),
  check(`(() => { const r=[...document.querySelectorAll('.review-swap')].map(b => b.getBoundingClientRect()); return r.length===14 && r.every(a => a.height>=44) && r.every((a,i) => r.slice(i+1).every(b => a.bottom<=b.top+1 || b.bottom<=a.top+1)) })()`, 'no two swap targets overlap'),
  ['set', 'viewport', '1440', '1200'],
])
const headings = `[...document.querySelectorAll('h2')].map(h => h.textContent).join('|')`
await scenario('empty week shows a hidden outline', [
  ...open('empty'), wait(`${headings}.includes('Nothing planned this week.')`),
  check(`[...document.querySelectorAll('button')].filter(b => b.textContent.trim()==='Plan week').length===1`, 'one Plan week button'),
  check(`(() => { const outline=[...document.querySelectorAll('[aria-hidden="true"]')].find(el => el.textContent.includes('Mon 2')); return outline?.checkVisibility() && outline.textContent.includes('Sun 8') && !document.querySelector('article') })()`, 'the outline carries the viewed week and no day articles'),
  ['set', 'viewport', '390', '844'], ...open('empty', '/es'), wait(`${headings}.includes('No hay nada planificado esta semana.')`),
  check(`document.documentElement.scrollWidth<=390`, 'Spanish phone empty week, no sideways scroll'),
  ['set', 'viewport', '1440', '1200'],
])
await scenario('generating shows the seven dates of the week being planned', [
  ...open(), savedBoard(), click('Plan week'), ev(`${f}.holdGeneration=true`), generateReady(), click('Generate menu'),
  wait(`document.querySelector('[role="status"][aria-busy="true"] article') && ${f}.releaseGeneration`),
  check(`(() => { const busy=document.querySelector('[role="status"][aria-busy="true"]'), days=[...busy.querySelectorAll('article')]; return days.length===7 && days[0].textContent.includes('Mon 9') && days[6].textContent.includes('Sun 15') && busy.textContent.includes('Building next week’s menu…') })()`, 'seven target-week notes under the status line'),
  ev(`${f}.holdGeneration=false; ${f}.releaseGeneration()`), mondaySwapReady(),
])
emit({ suite: 'planner-board', passed, failed, verdict: failed ? 'FAIL' : 'PASS', limitations: ['Planner HTTP fixture: no real menu persistence or provider calls.'] })
if (failed) throw new Error(`${failed} planner-board scenarios failed`)
