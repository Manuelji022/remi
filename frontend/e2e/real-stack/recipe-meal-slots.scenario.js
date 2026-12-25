export default async function scenario({ assert, browser, click, evaluate, open, saved, wait, emit, artifact }) {
  const readyButton = (label) =>
    `[...document.querySelectorAll('button')].some(button => button.textContent.trim() === ${JSON.stringify(label)} && !button.disabled)`
  const recipeList = `(document.querySelector('aside')?.innerText ?? '')`
  await open('ok', 'Plan week')
  // Recipes are managed on the onboarding recipe step, opened from the header.
  await click('Add recipes')
  await browser(['wait', '--text', 'What do you cook at home?'])
  const nameInput = 'input[name=recipeName]'
  const settled = `document.querySelector('dialog[open]') !== null && document.getAnimations().every(a => a.playState === 'finished')`
  const mealInput = (meal) => `input[type="checkbox"][value="${meal}"]`
  await wait(`document.querySelector('${mealInput('dinner')}')?.checked && !document.querySelector('${mealInput('lunch')}')?.checked`)
  await browser(['fill', nameInput, 'Shared recipe'])
  await browser(['focus', mealInput('lunch')])
  await browser(['press', 'Space'])
  await wait(`document.querySelector('${mealInput('lunch')}')?.checked && document.querySelector('${mealInput('dinner')}')?.checked`)
  await browser(['screenshot', artifact.replace(/\.json$/, '-form.png')])
  await browser(['focus', nameInput])
  await browser(['press', 'Enter'])
  await wait(`${recipeList}.includes('Shared recipe') && document.querySelector('${nameInput}')?.value === ''`)
  emit('Saving one new recipe keeps both meal choices')
  for (const meal of ['lunch', 'dinner']) {
    await click(`Edit Synthetic ${meal}`)
    // A click aimed while the sheet is still sliding in misses its button.
    await wait(settled)
    await click('Delete recipe')
    await wait(settled)
    await click('Delete')
    await wait(`!document.querySelector('dialog[open]') && !${recipeList}.includes('Synthetic ${meal}')`)
  }
  emit('The synthetic recipes are deleted from their edit sheet')

  await evaluate(`location.assign('/weekly-menu-planner'); true`)
  await wait(readyButton('Plan week'))
  await click('Plan week')
  await wait(readyButton('Generate menu'))
  await click('Generate menu')
  await wait(readyButton('Save menu'))
  assert.deepEqual(await saved(), [])
  const previewIds = await evaluate(`Array.from(document.querySelectorAll('.planner-ai-preview .review-slot[data-recipe-id]'), slot => slot.dataset.recipeId)`)
  const [sharedId] = previewIds
  assert(sharedId && !['e2e-lunch', 'e2e-dinner'].includes(sharedId))
  assert.deepEqual(previewIds, Array(14).fill(sharedId))
  emit('A single shared recipe covers every meal in the preview without saving', previewIds)
  await browser(['screenshot', artifact.replace(/\.json$/, '.png')])
  await click('Save menu')
  await browser(['wait', '--text', 'Weekly Menu saved.'])

  const rows = await saved()
  assert.equal(rows.length, 7)
  assert(rows.every((row) =>
    row.lunch_recipe_id === sharedId && row.dinner_recipe_id === sharedId
  ))
  emit('Accept saves the same recipe ID in both meals for all seven days', rows)
}
