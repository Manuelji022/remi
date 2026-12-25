// Acceptance criteria: ../RECIPE-QUANTITY.md
export default async function scenario({ assert, browser, evaluate, wait, open, sql, emit, artifact }) {
  const nameInput = 'dialog[open] input[name=recipeName]'
  const edit = `document.querySelector('.recipe-row button[aria-label$="Synthetic dinner"]')`
  const row = (n) => `dialog[open] .recipe-ingredient-row:nth-of-type(${n}) input`
  const quantities = async () =>
    (await sql`select quantity from recipe_ingredient where recipe_id='e2e-dinner' order by position`).map((r) => r.quantity)

  await open(undefined, 'Plan week')
  const origin = await evaluate('location.origin')
  const editRecipe = async (path) => {
    await browser(['open', `${origin}${path}?step=recipes`])
    await wait(`Object.keys(${edit} ?? {}).some(key => key.startsWith('__react'))`)
    await evaluate(`${edit}.click(); true`)
    await wait(`document.querySelector('${nameInput}') !== null`)
  }
  const save = async () => {
    await browser(['focus', nameInput])
    await browser(['press', 'Enter'])
    await wait(`document.querySelector('${nameInput}') === null`)
  }
  const fillRows = async (values) => {
    for (const [index, value] of values.entries()) {
      const n = index + 1
      if (!(await evaluate(`document.querySelector('${row(n)}') !== null`)))
        await evaluate(`document.querySelector('dialog[open] .recipe-ingredients-add').click(); true`)
      await browser(['fill', `${row(n)}[type=text]:not([inputmode])`, `Item ${n}`])
      await browser(['fill', `${row(n)}[inputmode=decimal]`, value])
    }
  }

  await editRecipe('/es/onboarding')
  await fillRows(['1.000', '1,5', '0.500', '1.000,5'])
  await browser(['screenshot', artifact.replace(/\.json$/, '.png')])
  await save()
  assert.deepEqual(await quantities(), [1000, 1.5, 0.5, 1000.5])
  emit('Spanish reads a point as thousands and keeps decimals')

  await editRecipe('/onboarding')
  await save()
  assert.deepEqual(await quantities(), [1000, 1.5, 0.5, 1000.5])
  emit('saving an unchanged recipe keeps every quantity')

  await editRecipe('/onboarding')
  await fillRows(['1,000', '1.000', '2.5', '1,000.5'])
  await save()
  assert.deepEqual(await quantities(), [1000, 1, 2.5, 1000.5])
  emit('English reads a comma as thousands and keeps decimals')
}
