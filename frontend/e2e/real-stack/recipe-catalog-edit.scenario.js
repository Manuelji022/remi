export default async function scenario({ browser, click, open, wait, emit, artifact }) {
  const nameInput = 'dialog[open] input[name=recipeName]'
  const mealInput = (meal) => `dialog[open] input[type="checkbox"][value="${meal}"]`
  const selected = (meal) => `document.querySelector('${mealInput(meal)}')?.checked`
  // The onboarding list shows each recipe's meals as chips beside its name.
  const listedWithBoth = `[...document.querySelectorAll('.recipe-row')].some(row => row.textContent.includes('Synthetic dinner') && row.querySelector('.recipe-row-slot-lunch') && row.querySelector('.recipe-row-slot-dinner'))`

  const openRecipes = async () => {
    await browser(['wait', '--text', 'What do you cook at home?'])
    await wait(`document.querySelector('button[aria-label="Edit Synthetic dinner"]') !== null`)
  }

  await open('ok', 'Plan week')
  await click('Add recipes')
  await openRecipes()
  await click('Edit Synthetic dinner')
  await wait(`${selected('dinner')} && !${selected('lunch')}`)
  await browser(['focus', mealInput('lunch')])
  await browser(['press', 'Space'])
  await wait(`${selected('lunch')} && ${selected('dinner')}`)
  await browser(['screenshot', artifact.replace(/\.json$/, '.png')])
  await browser(['focus', nameInput])
  await browser(['press', 'Enter'])
  await wait(`!document.querySelector('${nameInput}') && ${listedWithBoth}`)
  emit('Editing a dinner recipe adds lunch and keeps dinner')

  await browser(['reload'])
  await openRecipes()
  await wait(listedWithBoth)
  await click('Edit Synthetic dinner')
  await wait(`${selected('lunch')} && ${selected('dinner')}`)
  emit('Both meal types survive a reload and appear in the recipe editor')
}
