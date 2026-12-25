// Acceptance criteria: ../SCHEDULE-CANCEL.md
export default async function scenario({ assert, browser, evaluate, wait, click, open, seedRecipes, emit, artifact }) {
  const dialog = `document.querySelector('dialog.plan-week[open]')`
  const openDays = async () => {
    await click('Edit days')
    await wait(`${dialog} !== null`)
  }
  const generate = () =>
    evaluate(`[...${dialog}.querySelectorAll('button')].find(b => b.textContent.trim() === 'Generate menu').click(); true`)
  const cancel = async () => {
    await evaluate(`${dialog}.querySelector('.plan-week-cancel').click(); true`)
    await wait(`${dialog} === null`)
  }
  const generations = () => evaluate('window.generations')
  const settle = () => evaluate('new Promise(resolve => setTimeout(resolve, 1500))')
  // Confirms with the recipe check held, and returns what releases it.
  const generateHeld = async () => {
    const index = await evaluate('window.held.length')
    await generate()
    await wait(`window.held.length > ${index}`)
    return () => evaluate(`window.held[${index}](); true`)
  }

  await seedRecipes({
    lunch: ['Lentil salad', 'Vegetable rice', 'Potato omelette', 'Chicken couscous', 'Hummus wrap', 'Pumpkin soup', 'Avocado quinoa'],
    dinner: ['Roast vegetables', 'Barley soup', 'Baked hake', 'Mushroom noodles', 'Bean tacos', 'Cauliflower curry', 'Gazpacho'],
  })
  await open(undefined, 'Plan week')
  await click('Plan week')
  await wait(`${dialog} !== null`)
  // Server reads are held from here, so the previewed week's recipes never load.
  await evaluate(`(() => {
    window.held = []
    window.generations = 0
    const send = window.fetch.bind(window)
    window.fetch = (input, init) => {
      if (!String(input?.url ?? input).includes('_serverFn')) return send(input, init)
      if ((init?.method ?? input?.method ?? 'GET').toUpperCase() === 'POST') {
        window.generations++
        return send(input, init)
      }
      return new Promise((resolve, reject) => window.held.push(() => send(input, init).then(resolve, reject)))
    }
    return true
  })()`)
  await generate()
  await wait(`document.querySelector('.planner-ai-preview') !== null && window.held.length > 0`)
  assert.equal(await generations(), 1)

  await openDays()
  let release = await generateHeld()
  await cancel()
  await release()
  await settle()
  assert.equal(await generations(), 1, 'cancelled confirmation still generated')
  assert.equal(await evaluate(`!!document.querySelector('.planner-ai-preview')`), true)
  await browser(['screenshot', artifact.replace(/\.json$/, '.png')])
  emit('cancelling during the recipe check keeps the preview')

  await openDays()
  release = await generateHeld()
  await cancel()
  await openDays()
  await release()
  await settle()
  assert.equal(await generations(), 1, 'the cancelled confirmation generated')
  assert.equal(await evaluate(`${dialog} !== null`), true)
  emit('a reopened confirmation is left alone by the cancelled one')

  release = await generateHeld()
  await evaluate(`[...${dialog}.querySelector('[role="radiogroup"]').querySelectorAll('[role="radio"]')].at(-1).click(); true`)
  await release()
  await settle()
  assert.equal(await generations(), 1, 'generated from the days as they were')
  assert.equal(await evaluate(`${dialog} !== null`), true)
  emit('changing a day during the check does not generate the old days')

  const index = await evaluate('window.held.length')
  await generate()
  // The check is held only while the week's recipes are not loaded.
  await wait(`window.generations > 1 || window.held.length > ${index}`)
  await evaluate(`window.held.slice(${index}).forEach(release => release()); true`)
  await wait(`window.generations === 2 && ${dialog} === null`)
  emit('confirming without further changes generates')
}
