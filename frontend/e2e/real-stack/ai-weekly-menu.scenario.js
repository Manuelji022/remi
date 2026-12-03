import { mkdir, rm, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'

export default async function scenario({ assert, browser, evaluate, wait, click, open, accounting, saved, withRecipeTableHidden, seedDeterministicFixture, emit, artifact }) {
  const stem = join(dirname(artifact), 'deterministic-weekly-menu-results')
  await rm(`${stem}.json`, { force: true })
  const preview = "document.querySelector('.planner-ai-preview')"
  const skeleton = "document.querySelector('.planner-ai-skeleton')"
  const dialog = "document.querySelector('dialog[aria-labelledby=\"ai-generation-title\"][open]')"
  const textButton = (scope, label) =>
    `Array.from(${scope}.querySelectorAll('button')).find(button => button.textContent.trim() === ${JSON.stringify(label)})`
  const readyButton = textButton('document', 'Generate menu')
  // Same order as DAYS in the app: a card's data-day is the index of its saved row.day.
  const week = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
  const clickGeneration = (label) => click(label)
  async function generate(mock, label, first = false) {
    await open(mock, label)
    await clickGeneration(label)
    await wait(`${dialog} !== null`)
    if (first) emit('authenticated planner: Generate opens schedule dialog')
    await click('Confirm schedule and generate')
    if (!mock) {
      await wait(`${dialog} === null`)
      if (first) emit('confirmation closes dialog and settles to preview')
      await wait(`${preview} !== null`)
      const acceptButton = textButton(preview, 'Accept and save menu')
      await wait(`${acceptButton} && !${acceptButton}.disabled`)
    }
  }
  await generate(undefined, 'Generate menu', true)
  const shown = await evaluate(`Array.from(${preview}.querySelectorAll('.day-card'), card => ({day:Number(card.dataset.day), ids:Array.from(card.querySelectorAll('.meal-slot[data-recipe-id]'), slot=>slot.dataset.recipeId || null), names:Array.from(card.querySelectorAll('.meal-name'), s=>s.textContent)}))`)
  assert.deepEqual(shown.map((day) => day.day), [...week.keys()])
  assert(shown.every((day) => day.names.includes('Synthetic dinner') && day.names.includes('Synthetic lunch')))
  assert.deepEqual(await accounting(), { attempts: 1, leases: 0 })
  assert.deepEqual(await saved(), [])
  emit('real planner consumes one attempt, releases lease, preview does not save', shown)
  await browser(['screenshot', artifact.replace(/\.json$/, '.png')])
  await click('Accept and save menu')
  await browser(['wait', '--text', 'Weekly Menu saved.'])
  const baseline = await saved()
  const nextMonday = new Date()
  nextMonday.setUTCDate(nextMonday.getUTCDate() + ((8 - nextMonday.getUTCDay()) % 7 || 7))
  const target = nextMonday.toISOString().slice(0, 10)
  assert.equal(baseline.length, 7)
  assert.deepEqual(baseline.map((row) => row.day).sort(), [...week].sort())
  for (const row of baseline) {
    const day = shown.find((item) => item.day === week.indexOf(row.day))
    assert(day)
    assert.equal(row.week_start, target)
    assert.equal(row.scope, 'both')
    assert.equal(row.context, null)
    assert.deepEqual([row.lunch_recipe_id, row.dinner_recipe_id], day.ids)
  }
  emit('Accept persists exactly seven preview days and recipe IDs for next week', baseline)
  const errors = {
    error: 'Could not generate next week’s menu.',
    'rate-limited': 'You have reached the AI menu request limit.',
    'in-progress': 'An AI menu is already being generated for your account.',
    stale: 'The Calendar Week changed.',
  }
  for (const [mock, message] of Object.entries(errors)) {
    await generate(mock, 'Regenerate menu')
    await browser(['wait', '--text', message])
    await wait(`${skeleton} === null`)
    if (mock === 'error') {
      await browser(['wait', '--text', 'Retry generation'])
      await browser(['screenshot', artifact.replace(/\.json$/, '-error.png')])
    }
    assert.deepEqual(await accounting(), { attempts: 1, leases: 0 })
    assert.deepEqual(await saved(), baseline)
    emit(`${mock}: real server feedback, zero attempts, no lease, saved week unchanged`)
  }
  await open(undefined, 'Regenerate menu')
  await clickGeneration('Regenerate menu')
  await wait(`${dialog} !== null`)
  await withRecipeTableHidden(async () => {
    await click('Confirm schedule and generate')
    await browser(['wait', '--text', errors.error])
    await wait(`${skeleton} === null`)
  })
  assert.deepEqual(await accounting(), { attempts: 1, leases: 0 })
  assert.deepEqual(await saved(), baseline)
  emit('planner whose context read fails: loaded before the lease, so zero attempts and no lease')
  for (let attempts = 2; attempts <= 5; attempts++) {
    await generate(undefined, 'Regenerate menu')
    assert.deepEqual(await accounting(), { attempts, leases: 0 })
    assert.deepEqual(await saved(), baseline)
    emit(`guarded real planner generation ${attempts}: attempt recorded and lease released`)
  }
  await open(undefined, 'Regenerate menu')
  await clickGeneration('Regenerate menu')
  await wait(`${dialog} !== null`)
  await click('Confirm schedule and generate')
  await browser(['wait', '--text', errors['rate-limited']])
  assert.deepEqual(await accounting(), { attempts: 5, leases: 0 })
  assert.deepEqual(await saved(), baseline)
  emit('sixth real planner generation hits real rolling-hour DB limit; saved week unchanged')

  const fixture = await seedDeterministicFixture()
  const read = () => evaluate(`Array.from(${preview}.querySelectorAll('.day-card'), card => Array.from(card.querySelectorAll('.meal-slot'), slot => slot.dataset.recipeId || null))`)
  const assertions = []
  const check = async (name, run) => {
    await run()
    assertions.push({ name, verdict: 'PASS' })
    emit(name)
  }
  const origin = await evaluate('location.origin')
  await browser(['open', `${origin}/weekly-menu-planner`])
  await wait(`${readyButton} || ${textButton('document', 'Regenerate menu')}`)
  await evaluate("window.deterministicRequests = []; true")
  async function fresh(label) {
    await open(undefined, label)
    await click(label)
    await wait(`${dialog} !== null`)
    await evaluate(`Array.from(document.querySelector('dialog .panel-day-card').querySelectorAll('button')).find(b => b.textContent.includes('Office')).click(); true`)
    await click('Confirm schedule and generate')
    await wait(`${preview} !== null && ${textButton(preview, 'Accept and save menu')} && !${textButton(preview, 'Accept and save menu')}.disabled`)
    return read()
  }
  // The first flow starts on the saved current week. Its preview moves the view to
  // next week, which stays unsaved after discarding, so the button label differs.
  const first = await fresh('Regenerate menu')
  const repeated = await fresh('Generate menu')
  await check('same user, week, schedule and variant 0 produce identical menus', () => assert.deepEqual(repeated, first))
  await check('both fresh flows carry variant 0 without a mock parameter', async () => {
    assert.deepEqual(await evaluate('window.deterministicRequests.map(r => r.variant)'), [0, 0])
    assert.equal(await evaluate('window.deterministicRequests.every(r => r.mockScenario === undefined)'), true)
    assert.deepEqual(await evaluate('window.deterministicObservationErrors'), [])
  })
  await click('Generate another')
  await wait(`window.deterministicRequests.length === 3 && ${preview} !== null && ${textButton(preview, 'Accept and save menu')} && !${textButton(preview, 'Accept and save menu')}.disabled`)
  const another = await read()
  await check('Generate another carries variant 1 and changes the proposal', async () => {
    assert.deepEqual(await evaluate('window.deterministicRequests.map(r => r.variant)'), [0, 0, 1])
    assert.notDeepEqual(another, repeated)
    assert.deepEqual(await accounting(), { attempts: 3, leases: 0 })
  })
  await check('covered slots stay empty; every home assignment belongs to the owned catalog and fits its slot', () => {
    for (const menu of [first, repeated, another]) {
      assert.equal(menu.length, 7)
      menu.forEach((day, d) => {
        assert.equal(day.length, 2)
        day.forEach((id, s) => {
          if (d === 0 && s === 0) return assert.equal(id, null)
          const recipe = fixture.catalog.find(candidate => candidate.id === id)
          assert(recipe, `unknown recipe ${id}`)
          assert(recipe.slots.includes(s === 0 ? 'lunch' : 'dinner'))
        })
      })
    }
  })
  await check('current-week recipes are avoided with ample fresh alternatives', () => {
    for (const menu of [first, repeated, another])
      assert(menu.flat().every(id => !fixture.historyRecipeIds.includes(id)))
  })
  await browser(['screenshot', `${stem}-preview.png`])
  const beforeEditCalls = await evaluate('window.deterministicRequests.length')
  const slot = `${preview}.querySelectorAll('.day-card')[1].querySelectorAll('.meal-slot')[1]`
  const alternative = fixture.catalog.find(recipe => recipe.slots.includes('dinner') && recipe.id !== another[1][1])
  await evaluate(`${slot}.querySelector('.meal-swap').scrollIntoView({ block: 'center' }); true`)
  await click('Swap Tuesday dinner')
  await browser(['find', 'role', 'menuitemradio', 'click', '--name', `Deterministic dinner ${alternative.id.split('-').at(-1)}`, '--exact'])
  await wait(`${slot}.dataset.recipeId === ${JSON.stringify(alternative.id)}`)
  await wait(`Array.from(document.querySelectorAll('.menu')).every(menu => getComputedStyle(menu).display === 'none')`)
  const edited = await read()
  await check('manual edit changes only one slot without another generation request or attempt', async () => {
    const expected = structuredClone(another)
    expected[1][1] = alternative.id
    assert.deepEqual(edited, expected)
    assert.equal(await evaluate('window.deterministicRequests.length'), beforeEditCalls)
    assert.deepEqual(await accounting(), { attempts: 3, leases: 0 })
  })
  await click('Accept and save menu')
  await browser(['wait', '--text', 'Weekly Menu saved.'])
  const rows = (await saved()).filter(row => row.week_start === target).sort((a, b) => week.indexOf(a.day) - week.indexOf(b.day))
  await check('Accept persists exactly the visible edited menu and schedule in PostgreSQL', () => {
    assert.equal(rows.length, 7)
    assert.deepEqual(rows.map(row => [row.lunch_recipe_id, row.dinner_recipe_id]), edited)
    assert.deepEqual(rows.map(row => [row.context, row.scope]), week.map((_, d) => d === 0 ? ['office', 'dinner'] : [null, 'both']))
  })
  await browser(['screenshot', `${stem}-accepted.png`])
  await mkdir(dirname(artifact), { recursive: true })
  // Keep volatile dates, database-generated IDs, ports and durations out of this
  // artifact so two complete runs can be compared byte for byte.
  await writeFile(`${stem}.json`, JSON.stringify({
    scenario: 'deterministic-weekly-menu', verdict: 'PASS', userId: 'real-stack-user',
    catalog: fixture.catalog, historyRecipeIds: fixture.historyRecipeIds,
    variants: [0, 0, 1], first, repeated, another, edited,
    persisted: rows.map(({ day, context, scope, lunch_recipe_id, dinner_recipe_id }) => ({ day, context, scope, lunch_recipe_id, dinner_recipe_id })),
    assertions,
  }, null, 2) + '\n')
}
