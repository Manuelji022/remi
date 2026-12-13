import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'

// Acceptance criteria: ../WEEK-REVIEW.md
export default async function scenario({ assert, browser, evaluate, wait, click, open, saved, seedRecipes, emit, artifact }) {
  const dir = join(dirname(artifact), 'week-review')
  await mkdir(dir, { recursive: true })
  const assertions = []
  const check = async (name, run) => {
    await run()
    assertions.push(name)
    emit(name)
  }
  const preview = "document.querySelector('.planner-ai-preview')"
  const days = `Array.from(document.querySelectorAll('.planner-ai-preview ol.review-days > li.review-day'))`
  const slot = (day, meal) =>
    `document.querySelector('.review-day[data-day="${day}"] .review-slot[data-slot="${meal}"]')`
  const ids = () =>
    evaluate(`${days}.map(day => Array.from(day.querySelectorAll('.review-slot'), slot => slot.dataset.recipeId || null))`)
  const nameOf = (day, meal) =>
    evaluate(`${slot(day, meal)}.querySelector('.review-slot-name').textContent`)
  const acceptable = () =>
    wait(`${preview}?.querySelector('.review-swap:not(:disabled)') !== null`)
  const viewport = async (width, height) => {
    await browser(['set', 'viewport', String(width), String(height)])
    await wait(`window.innerWidth === ${width}`)
  }
  const shot = (name) => browser(['screenshot', join(dir, `${name}.png`), '--full'])
  const menusClosed = () =>
    wait(`Array.from(document.querySelectorAll('.menu')).every(menu => getComputedStyle(menu).display === 'none')`)

  await seedRecipes({
    lunch: ['Pasta con garbanzos y limón', 'Ensalada de lentejas crujientes', 'Arroz con verduras de temporada', 'Tortilla de patatas', 'Cuscús con pollo', 'Quinoa con aguacate', 'Fideuá de setas', 'Crema de calabaza', 'Wrap de hummus'],
    dinner: ['Verduras asadas con queso feta', 'Sopa de cebada y champiñones', 'Merluza al horno con patatas panaderas y pimientos', 'Pizza casera', 'Revuelto de espárragos', 'Tacos de frijoles', 'Curry de coliflor', 'Gazpacho', 'Berenjenas rellenas'],
  })
  await open(undefined, 'Plan week')
  const origin = await evaluate('location.origin')
  await browser(['open', `${origin}/es/weekly-menu-planner`])
  await wait(`Array.from(document.querySelectorAll('button')).some(b => b.textContent.trim() === 'Planificar semana' && !b.disabled)`)
  await click('Planificar semana')
  await wait(`document.querySelector('dialog.plan-week[open]') !== null`)
  for (const [group, place] of [[0, 'Oficina'], [2 * 1 + 1, 'Fuera'], [2 * 5, 'Fuera'], [2 * 5 + 1, 'Fuera']]) {
    await evaluate(`Array.from(document.querySelectorAll('dialog.plan-week [role="radiogroup"]')[${group}].querySelectorAll('[role="radio"]')).find(b => b.textContent === '${place}').click(); true`)
  }
  await click('Generar menú')
  await wait(`${preview} !== null`)
  await acceptable()

  await check('the preview is one ordered list of seven days, Monday first', async () => {
    assert.equal(await evaluate(`document.querySelectorAll('.planner-ai-preview ol.review-days').length`), 1)
    assert.deepEqual(await evaluate(`${days}.map(day => Number(day.dataset.day))`), [0, 1, 2, 3, 4, 5, 6])
    assert.deepEqual(
      await evaluate(`${days}.map(day => day.querySelector('h3').textContent.split(' ')[0])`),
      ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'],
    )
  })
  await check('office and eating-out meals say why and offer no recipe', async () => {
    const away = (day, meal) => evaluate(`[${slot(day, meal)}.dataset.away, ${slot(day, meal)}.textContent.includes('Oficina'), ${slot(day, meal)}.textContent.includes('Fuera'), ${slot(day, meal)}.querySelector('button')]`)
    assert.deepEqual(await away(0, 'lunch'), ['office', true, false, null])
    assert.deepEqual(await away(1, 'dinner'), ['out', false, true, null])
    assert.deepEqual(await away(5, 'lunch'), ['out', false, true, null])
    assert.deepEqual(await away(5, 'dinner'), ['out', false, true, null])
    assert.equal(await evaluate(`document.querySelectorAll('.planner-ai-preview .review-swap').length`), 10)
  })

  const layout = () =>
    evaluate(`(() => { const rows = ${days}.map(day => Array.from(day.querySelectorAll('.review-slot'), s => s.getBoundingClientRect())); const targets = Array.from(document.querySelectorAll('.planner-ai-preview .review-swap'), b => b.getBoundingClientRect()); return {
      sideBySide: rows.every(([l, d]) => Math.abs(l.top - d.top) < 1 && l.right <= d.left),
      stacked: rows.every(([l, d]) => d.top >= l.bottom - 1),
      aligned: rows.every(([l, d]) => Math.abs(l.left - rows[0][0].left) < 1 && Math.abs(d.left - rows[0][1].left) < 1),
      noOverflow: document.documentElement.scrollWidth <= window.innerWidth,
      tall: targets.every(t => t.height >= 44),
      apart: targets.every((a, i) => targets.slice(i + 1).every(b => a.bottom <= b.top + 1 || b.bottom <= a.top + 1 || a.right <= b.left + 1 || b.right <= a.left + 1)),
    } })()`)
  await viewport(1440, 1200)
  await check('desktop: lunch and dinner in aligned columns, separate 44px targets', async () => {
    assert.deepEqual(await layout(), { sideBySide: true, stacked: false, aligned: true, noOverflow: true, tall: true, apart: true })
  })
  await shot('meals-es-1440')
  await viewport(390, 844)
  await check('phone: dinner stacks under lunch with no sideways scroll, separate 44px targets', async () => {
    assert.deepEqual(await layout(), { sideBySide: false, stacked: true, aligned: true, noOverflow: true, tall: true, apart: true })
  })
  await shot('meals-es-390')

  const before = await ids()
  const requests = await evaluate('window.deterministicRequests.length')
  const choose = (current) =>
    evaluate(`(() => { const items = Array.from(document.querySelectorAll('.menu:popover-open [role="menuitemradio"]')); const item = items.find(i => i.textContent.trim() !== 'Sin receta' && i.textContent.trim() !== ${JSON.stringify(current)}); item.click(); return item.textContent.trim() })()`)
  const tuesday = await nameOf(1, 'lunch')
  await evaluate(`${slot(1, 'lunch')}.querySelector('.review-swap').scrollIntoView({ block: 'center' }); ${slot(1, 'lunch')}.querySelector('.review-swap').click(); true`)
  await wait(`document.querySelector('.menu:popover-open')?.contains(document.activeElement)`)
  await shot('options-es-390')
  const picked = await choose(tuesday)
  await menusClosed()
  await check('tapping a recipe then an option changes that meal only, with no request or save', async () => {
    assert.equal(await nameOf(1, 'lunch'), picked)
    const after = await ids()
    assert.notEqual(after[1][0], before[1][0])
    after[1][0] = before[1][0]
    assert.deepEqual(after, before)
    assert.equal(await evaluate('window.deterministicRequests.length'), requests)
    assert.deepEqual(await saved(), [])
  })

  await viewport(1440, 1200)
  const trigger = `${slot(2, 'dinner')}.querySelector('.review-swap')`
  const focused = () => evaluate(`document.activeElement === ${trigger}`)
  await check('keyboard: Escape keeps the meal, Enter and arrows change it, focus returns', async () => {
    const original = await nameOf(2, 'dinner')
    assert.equal(await evaluate(`${trigger}.getAttribute('aria-label')`), `${original}, Cambiar cena · Miércoles`)
    await evaluate(`${trigger}.focus(); true`)
    await browser(['press', 'Enter'])
    await wait(`document.querySelector('.menu:popover-open')?.contains(document.activeElement)`)
    await browser(['press', 'Escape'])
    await menusClosed()
    assert.equal(await focused(), true)
    assert.equal(await nameOf(2, 'dinner'), original)
    await browser(['press', 'Enter'])
    await wait(`document.querySelector('.menu:popover-open')?.contains(document.activeElement)`)
    await browser(['press', 'ArrowDown'])
    if (await evaluate(`document.activeElement.textContent.trim() === ${JSON.stringify(original)}`)) await browser(['press', 'ArrowDown'])
    const next = await evaluate('document.activeElement.textContent.trim()')
    await browser(['press', 'Enter'])
    await menusClosed()
    assert.equal(await nameOf(2, 'dinner'), next)
    assert.notEqual(next, original)
    assert.equal(await focused(), true)
  })

  const shown = await ids()
  await evaluate(`Array.from(${preview}.querySelectorAll('button')).find(b => b.textContent.trim() === 'Aceptar y guardar menú').click(); true`)
  await browser(['wait', '--text', 'Menú Semanal guardado.'])
  await check('saving keeps exactly the listed meals, and the saved board is unchanged', async () => {
    const week = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
    const rows = (await saved()).sort((a, b) => week.indexOf(a.day) - week.indexOf(b.day))
    assert.deepEqual(rows.map((row) => [row.lunch_recipe_id, row.dinner_recipe_id]), shown)
    await wait(`document.querySelectorAll('.planner-day-grid article.day-card').length === 7`)
    assert.deepEqual(await evaluate(`[document.querySelector('.review-days'), document.querySelector('.planner-shell .day-card button')]`), [null, null])
  })

  // Dates, ports and durations stay out so two runs can be compared.
  await writeFile(join(dir, 'meals-results.json'), JSON.stringify({ scenario: 'week-review', verdict: 'PASS', assertions }, null, 2) + '\n')
}
