export default async function scenario({ browser, click, open, wait, emit, artifact }) {
  const nameInput = 'dialog[open] input[name=recipeName]'
  const mealInput = (meal) => `dialog[open] input[type="checkbox"][value="${meal}"]`
  const selected = (meal) => `document.querySelector('${mealInput(meal)}')?.checked`
  const catalogHasBoth = `[...document.querySelectorAll('.panel-recipe-card')].some(card => card.textContent.includes('Synthetic dinner') && card.textContent.includes('Lunch and dinner'))`

  const openCatalog = async () => {
    await wait(`[...document.querySelectorAll('button')].some(button => button.textContent.trim().startsWith('Preferences') && !button.disabled)`)
    await browser(['find', 'role', 'button', 'click', '--name', 'Preferences'])
    await browser(['find', 'role', 'tab', 'click', '--name', 'My Recipes', '--exact'])
    await wait(`document.querySelector('button[aria-label="Edit Synthetic dinner"]') !== null`)
  }

  await open('ok', 'Generate menu')
  await openCatalog()
  await click('Edit Synthetic dinner')
  await wait(`${selected('dinner')} && !${selected('lunch')}`)
  await browser(['focus', mealInput('lunch')])
  await browser(['press', 'Space'])
  await wait(`${selected('lunch')} && ${selected('dinner')}`)
  await browser(['screenshot', artifact.replace(/\.json$/, '.png')])
  await browser(['focus', nameInput])
  await browser(['press', 'Enter'])
  await wait(`!document.querySelector('${nameInput}') && ${catalogHasBoth}`)
  emit('Editing a dinner recipe adds lunch and keeps dinner')

  await browser(['reload'])
  await openCatalog()
  await wait(catalogHasBoth)
  await click('Edit Synthetic dinner')
  await wait(`${selected('lunch')} && ${selected('dinner')}`)
  emit('Both meal types survive a reload and appear in the existing recipe editor')
}
