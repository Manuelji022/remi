// Acceptance criteria: ../RECIPE-FORM-ERRORS.md
export default async function scenario({ assert, browser, evaluate, wait, sql, userId, useSession, emit, artifact }) {
  const base = new URL(process.env.BETTER_AUTH_URL).origin
  const fill = (label, value) => browser(['find', 'label', label, 'fill', value, '--exact'])
  const errorShown = (text) =>
    wait(`[...document.querySelectorAll('.recipe-ingredients .field-error')].some(e => e.textContent.includes(${JSON.stringify(text)}) && e.querySelector('svg'))`)
  const save = `document.querySelector('[data-testid="panel-add-recipe"]')`

  await browser(['open', `${base}/api/auth/get-session`])
  await useSession(userId)
  await browser(['set', 'viewport', '1440', '1200'])
  await browser(['open', `${base}/onboarding?step=recipes`])
  await wait(`Object.keys(document.querySelector('.recipe-form') ?? {}).some(key => key.startsWith('__react'))`)
  await fill("What's the dish called?", 'Checked soup')

  await fill('Quantity of ingredient 1', '200')
  await errorShown('Name each ingredient that has a quantity or unit.')
  await wait(`${save}.disabled`)
  await browser(['screenshot', artifact.replace(/\.json$/, '.png'), '--full'])
  emit('a nameless row with a quantity blocks saving and says why')

  await fill('Ingredient 1', 'Stock')
  for (const value of ['1/2', '-1']) {
    await fill('Quantity of ingredient 1', value)
    await errorShown('Use a number like 2 or 0.5, with up to three decimals.')
    await wait(`${save}.disabled`)
  }
  emit('a refused quantity says which format is accepted')

  await fill('Quantity of ingredient 1', '0.5')
  await wait(`!${save}.disabled`)
  await evaluate(`${save}.click(); true`)
  await wait(`document.querySelector('input[name=recipeName]').value === ''`)
  const rows = await sql`select i.name, i.quantity::float as quantity from recipe_ingredient i join recipe r on r.id = i.recipe_id where r.name = 'Checked soup'`
  assert.deepEqual(Array.from(rows, (row) => [row.name, row.quantity]), [['Stock', 0.5]])
  emit('a named ingredient with a valid quantity saves')
}
