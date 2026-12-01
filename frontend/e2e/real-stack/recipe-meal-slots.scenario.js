export default async function scenario({ assert, browser, click, evaluate, open, saved, wait, emit, artifact }) {
  const readyButton = (label) =>
    `[...document.querySelectorAll('button')].some(button => button.textContent.trim() === ${JSON.stringify(label)} && !button.disabled)`
  await open('ok', 'Generate menu')
  await browser(['find', 'role', 'button', 'click', '--name', 'Preferences'])
  await browser(['find', 'role', 'tab', 'click', '--name', 'My Recipes', '--exact'])
  await wait(readyButton('Add recipe'))
  await click('Add recipe')
  const nameInput = 'dialog[open] input[name=recipeName]'
  const mealInput = (meal) => `dialog[open] input[type="checkbox"][value="${meal}"]`
  await wait(`document.querySelector('${mealInput('dinner')}')?.checked && !document.querySelector('${mealInput('lunch')}')?.checked`)
  await browser(['fill', nameInput, 'Shared recipe'])
  await browser(['focus', mealInput('lunch')])
  await browser(['press', 'Space'])
  await wait(`document.querySelector('${mealInput('lunch')}')?.checked && document.querySelector('${mealInput('dinner')}')?.checked`)
  await browser(['screenshot', artifact.replace(/\.json$/, '-form.png')])
  await browser(['focus', nameInput])
  await browser(['press', 'Enter'])
  await wait(`[...document.querySelectorAll('.panel-recipe-card')].some(card => card.textContent.includes('Shared recipe') && card.textContent.includes('Lunch and dinner')) && document.querySelector('${nameInput}')?.value === ''`)
  await click('Close')
  await wait(`!document.querySelector('${nameInput}') && document.querySelector('button[aria-label="Delete Synthetic lunch"]') !== null`)
  emit('Saving one new recipe keeps both meal choices')
  for (const meal of ['lunch', 'dinner']) {
    await click(`Delete Synthetic ${meal}`)
    await wait(`!document.querySelector('button[aria-label="Delete Synthetic ${meal}"]') && ${readyButton('Cancel')}`)
  }
  await click('Cancel')

  await wait(`!document.querySelector('dialog[open]') && ${readyButton('Generate menu')}`)
  await click('Generate menu')
  await wait(readyButton('Confirm schedule and generate'))
  await click('Confirm schedule and generate')
  await wait(readyButton('Accept and save menu'))
  assert.deepEqual(await saved(), [])
  const previewIds = await evaluate(`Array.from(document.querySelectorAll('.planner-ai-preview .meal-slot[data-recipe-id]'), slot => slot.dataset.recipeId)`)
  const [sharedId] = previewIds
  assert(sharedId && !['e2e-lunch', 'e2e-dinner'].includes(sharedId))
  assert.deepEqual(previewIds, Array(14).fill(sharedId))
  emit('A single shared recipe covers every meal in the preview without saving', previewIds)
  await browser(['screenshot', artifact.replace(/\.json$/, '.png')])
  await click('Accept and save menu')
  await browser(['wait', '--text', 'Weekly Menu saved.'])

  const rows = await saved()
  assert.equal(rows.length, 7)
  assert(rows.every((row) =>
    row.lunch_recipe_id === sharedId && row.dinner_recipe_id === sharedId
  ))
  emit('Accept saves the same recipe ID in both meals for all seven days', rows)
}
