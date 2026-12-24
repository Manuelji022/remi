import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'

// Acceptance criteria: ../WEEK-REVIEW.md
export default async function scenario({ assert, browser, evaluate, wait, click, open, saved, seedRecipes, withRecipeTableHidden, emit, artifact }) {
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

  const button = (label) =>
    `Array.from(document.querySelectorAll('button')).find(b => b.textContent.trim() === ${JSON.stringify(label)})`
  const press = (label) => evaluate(`${button(label)}.click(); true`)
  const tourStep = (step) =>
    wait(`document.querySelector('.planner-tour')?.textContent.includes('Paso ${step} de 3')`)
  await check('tour steps 2 and 3 still appear on the review', async () => {
    await tourStep(2)
    await press('Siguiente')
    await tourStep(3)
    await press('Listo')
    await wait(`document.querySelector('.planner-tour') === null`)
  })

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

  const heading = 'Tu menú para la semana'
  const review = (width) =>
    evaluate(`(() => { const box = (e) => e.getBoundingClientRect(); const save = box(document.querySelector('.review-save')), list = box(document.querySelector('.review-week')), aside = box(document.querySelector('.review-summary')); return {
      saveOnScreen: save.top >= 0 && save.bottom <= window.innerHeight && save.height >= 44,
      beside: aside.left >= list.right,
      pinned: Math.abs(window.innerHeight - aside.bottom) < 1,
      noOverflow: document.documentElement.scrollWidth <= ${width},
    } })()`)
  await check('the review is headed, hinted and keeps only the week switcher', async () => {
    assert.equal(await evaluate(`document.querySelector('.planner-ai-preview h2').textContent`), heading)
    assert.equal(await evaluate(`${preview}.textContent.includes('Toca una receta para cambiarla')`), true)
    assert.equal(await evaluate(`${button('Editar días')} !== undefined`), true)
    assert.equal(await evaluate(`document.querySelector('.planner-week-nav') !== null`), true)
    assert.equal(await evaluate(`document.querySelector('.planner-generate')`), null)
  })
  await check('the summary counts the meals to cook as listed', async () => {
    const meals = await evaluate(`document.querySelectorAll('.planner-ai-preview .review-swap').length`)
    assert.equal(await evaluate(`document.querySelector('.review-summary .plan-week-dishes').textContent`), `${meals} platos`)
    assert.equal(await evaluate(`document.querySelector('.review-summary .plan-week-facts').textContent.includes('1 día de oficina')`), true)
  })
  await evaluate('window.scrollTo(0, 0); true')
  await check('desktop: the summary is a column with the save button on screen', async () => {
    const { pinned, ...seen } = await review(1440)
    assert.deepEqual(seen, { saveOnScreen: true, beside: true, noOverflow: true })
  })
  await shot('review-es-1440')
  await viewport(390, 844)
  await evaluate('window.scrollTo(0, 0); true')
  await check('phone: the save bar is pinned to the bottom without scrolling', async () => {
    assert.deepEqual(await review(390), { saveOnScreen: true, beside: false, pinned: true, noOverflow: true })
  })
  // Viewport captures: a full-page one would draw the pinned bar mid-list.
  await browser(['screenshot', join(dir, 'review-es-390.png')])
  await evaluate('window.scrollTo(0, document.body.scrollHeight); true')
  await check('phone: scrolled to the end, the bar covers neither meals nor actions', async () => {
    assert.equal(await evaluate(`${button('Descartar vista previa')}.getBoundingClientRect().bottom <= document.querySelector('.review-summary').getBoundingClientRect().top`), true)
  })
  await browser(['screenshot', join(dir, 'review-es-390-end.png')])
  await viewport(1440, 1200)

  const meals = await ids()
  await check('changing week asks first, and keeping the preview changes nothing', async () => {
    await evaluate(`document.querySelector('.planner-week-nav button').click(); true`)
    await wait(`document.querySelector('dialog[aria-labelledby="ai-preview-discard-title"][open]') !== null`)
    await press('Conservar vista previa')
    await wait(`document.querySelector('dialog[open]') === null`)
    assert.deepEqual(await ids(), meals)
  })
  await check('leaving the page asks first, and keeping the preview stays on it', async () => {
    await evaluate(`document.querySelector('.site-header .header-logo').click(); true`)
    await wait(`document.querySelector('dialog[aria-labelledby="ai-preview-discard-title"][open]') !== null`)
    await press('Conservar vista previa')
    await wait(`document.querySelector('dialog[open]') === null`)
    assert.equal(await evaluate('location.pathname'), '/es/weekly-menu-planner')
    assert.deepEqual(await ids(), meals)
  })
  await check('Editar días reopens the plan screen and cancelling restores the preview', async () => {
    await press('Editar días')
    await wait(`document.querySelector('dialog.plan-week[open]') !== null`)
    await browser(['press', 'Escape'])
    await wait(`${preview} !== null && document.querySelector('dialog.plan-week') === null`)
    await acceptable()
    assert.deepEqual(await ids(), meals)
  })

  const shown = await ids()
  await check('a failed save keeps the preview, with the retry by the save button', async () => {
    await withRecipeTableHidden(async () => {
      await press('Guardar menú')
      await wait(`document.querySelector('.review-summary [role="alert"] button') !== null`)
    })
    assert.deepEqual(await ids(), shown)
    assert.deepEqual(await saved(), [])
  })
  await press('Reintentar el guardado')
  await browser(['wait', '--text', 'Menú Semanal guardado.'])
  await check('saving keeps exactly the listed meals, with only home meals editable', async () => {
    const week = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
    const rows = (await saved()).sort((a, b) => week.indexOf(a.day) - week.indexOf(b.day))
    assert.deepEqual(rows.map((row) => [row.lunch_recipe_id, row.dinner_recipe_id]), shown)
    await wait(`document.querySelectorAll('.planner-day-grid article.day-card').length === 7`)
    assert.equal(await evaluate(`document.querySelectorAll('.day-card button.meal-slot').length`), 10)
    assert.equal(await evaluate(`document.querySelector('.day-card[data-day="5"] button')`), null)
  })

  const dinner = (day) => `document.querySelector('.day-card[data-day="${day}"] button[data-slot="dinner"]')`
  const editor = `document.querySelector('dialog.meal-editor[open]')`
  const edit = async (day) => {
    await evaluate(`${dinner(day)}.scrollIntoView({block:'center'}); ${dinner(day)}.click(); true`)
    await wait(`${editor} !== null`)
  }
  const chooseEdit = async (label) => {
    await evaluate(`Array.from(${editor}.querySelectorAll('button')).find(b => b.textContent.includes(${JSON.stringify(label)})).click(); true`)
    await wait(`${editor} === null`)
  }
  const expected = await saved()
  const monday = expected.find(row => row.day === 'Monday')
  const sunday = expected.find(row => row.day === 'Sunday')
  const original = monday.dinner_recipe_id
  await evaluate('window.scrollTo(0, 0); true')
  await shot('saved-es-1440')
  await viewport(390, 844)
  await check('phone: a day context stays inside its own column, clear of the meals', async () => {
    // Offsets ignore the note's tilt. Stacked past days are shown just to measure.
    const badges = await evaluate(`(() => {
      const stacked = Array.from(document.querySelectorAll('.planner-day-grid > [hidden]'))
      stacked.forEach(day => { day.hidden = false })
      const seen = Array.from(document.querySelectorAll('.day-card:not(.day-card-today) .badge'), badge => ({
        text: badge.textContent,
        fits: badge.offsetWidth <= badge.closest('.day-card-header').clientWidth && badge.scrollWidth <= badge.clientWidth,
      }))
      stacked.forEach(day => { day.hidden = true })
      return seen
    })()`)
    assert.ok(badges.some(badge => badge.text === 'Comer fuera'))
    assert.deepEqual(badges.filter(badge => !badge.fits), [])
  })
  await browser(['screenshot', join(dir, 'saved-es-390.png'), '--full'])
  await check('saved board: cancel keeps the database intact, away dinners are not destinations', async () => {
    await edit(0)
    assert.equal(await evaluate(`/martes|sábado/i.test(${editor}.textContent)`), false)
    assert.equal(await evaluate(`document.documentElement.scrollWidth <= innerWidth`), true)
    await wait(`${editor}.getAnimations().every(a => a.playState === 'finished')`)
    await browser(['screenshot', join(dir, 'edit-dinner-es-390.png')])
    await browser(['press', 'Escape'])
    await wait(`document.querySelector('dialog.meal-editor') === null`)
    assert.equal(await evaluate(`document.activeElement === ${dinner(0)}`), true)
    assert.deepEqual(await saved(), expected)
  })
  await check('saved board: swap two dinners, clear one, move into it and fill the gap', async () => {
    const name = day => evaluate(`${dinner(day)}.querySelector('.meal-name').textContent`)
    const first = await name(0)
    const last = await name(6)
    await edit(0)
    await chooseEdit('Intercambiar con el domingo')
    monday.dinner_recipe_id = sunday.dinner_recipe_id
    sunday.dinner_recipe_id = original
    assert.deepEqual(await saved(), expected)
    assert.equal(await name(0), last)
    assert.equal(await name(6), first)
    await edit(0)
    await press('Otra receta')
    await wait(`${editor}.getAnimations().every(a => a.playState === 'finished')`)
    await browser(['screenshot', join(dir, 'other-recipe-es-390.png')])
    await chooseEdit('Dejar sin receta')
    monday.dinner_recipe_id = null
    assert.deepEqual(await saved(), expected)
    await viewport(1440, 1000)
    await edit(6)
    await wait(`${editor}.getAnimations().every(a => a.playState === 'finished')`)
    await browser(['screenshot', join(dir, 'move-dinner-es-1440.png')])
    await chooseEdit('Mover al lunes')
    monday.dinner_recipe_id = original
    sunday.dinner_recipe_id = null
    assert.deepEqual(await saved(), expected)
    assert.equal(await name(0), first)
    await edit(6)
    await chooseEdit('Pizza casera')
    sunday.dinner_recipe_id = 'named-dinner-3'
    assert.deepEqual(await saved(), expected)
    assert.equal(await name(6), 'Pizza casera')
  })
  await viewport(1440, 1200)

  await check('over a saved week the button replaces it, with no extra dialog, and discard still asks', async () => {
    const baseline = await saved()
    await wait(`${button('Planificar semana')} && !${button('Planificar semana')}.disabled`)
    await press('Planificar semana')
    await wait(`document.querySelector('dialog.plan-week[open]') !== null`)
    await press('Generar menú')
    await wait(`${preview} !== null`)
    await acceptable()
    assert.equal(await evaluate(`document.querySelector('.review-save').textContent.trim()`), 'Reemplazar menú')
    await press('Descartar vista previa')
    await wait(`document.querySelector('dialog[aria-labelledby="ai-preview-discard-title"][open]') !== null`)
    await press('Conservar vista previa')
    await wait(`document.querySelector('dialog[open]') === null`)
    await evaluate('window.scrollTo(0, 0); true')
    await browser(['screenshot', join(dir, 'replace-es-1440.png')])
    await press('Reemplazar menú')
    await wait(`${preview} === null`)
    assert.equal(await evaluate(`document.querySelector('dialog[open]')`), null)
    assert.equal((await saved()).length, baseline.length)
  })

  // Dates, ports and durations stay out so two runs can be compared.
  await writeFile(join(dir, 'results.json'), JSON.stringify({ scenario: 'week-review', verdict: 'PASS', assertions }, null, 2) + '\n')
}
