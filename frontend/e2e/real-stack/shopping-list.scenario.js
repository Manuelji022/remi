// Acceptance criteria: ../SHOPPING-LIST.md
export default async function scenario({ assert, browser, evaluate, wait, open, sql, seedDeterministicFixture, emit, artifact }) {
  await seedDeterministicFixture()
  const ingredients = [
    ['det-lunch-0', 'Pasta', 200, 'g'],
    ['det-lunch-0', 'Salt', null, null],
    ['det-lunch-1', 'Pasta', 50, 'g'],
    ['det-dinner-0', 'Stock', 500, 'ml'],
    ['det-dinner-1', 'Not planned', 1, 'unit'],
  ]
  for (const [position, [recipeId, name, quantity, unit]] of ingredients.entries())
    await sql`insert into recipe_ingredient (id,recipe_id,name,quantity,unit,position) values (${`shopping-${position}`},${recipeId},${name},${quantity},${unit},${position})`
  await sql`update recipe set slots=ARRAY['lunch','dinner']::text[] where id='det-dinner-0'`
  // Pasta: 3 × 200 g + 1 × 50 g. Stock: twice on Monday and once on Thursday.
  for (const [day, lunch, dinner] of [
    ['Monday', 'det-dinner-0', 'det-dinner-0'],
    ['Tuesday', 'det-lunch-0', null],
    ['Wednesday', 'det-lunch-0', null],
    ['Thursday', 'det-lunch-0', 'det-dinner-0'],
    ['Friday', 'det-lunch-1', null],
  ])
    await sql`update weekly_menu_day set lunch_recipe_id=${lunch}, dinner_recipe_id=${dinner} where weekly_menu_id='det-history' and day=${day}`

  await open(undefined, 'Plan week')
  await wait(`Array.from(document.querySelectorAll('button[aria-haspopup="dialog"]')).some(b => b.textContent.includes('Shopping list') && !b.disabled)`)
  await evaluate(`Array.from(document.querySelectorAll('button[aria-haspopup="dialog"]')).find(b => b.textContent.includes('Shopping list')).click(); true`)
  await wait(`document.querySelectorAll('.shopping-ticket-list li').length > 0`)
  const lines = await evaluate(`Array.from(document.querySelectorAll('.shopping-ticket-list li'), li => [li.querySelector('input').labels[0].textContent, li.querySelector('.shopping-ticket-qty')?.textContent ?? null])`)
  // The drawer slides in; capture it at rest.
  await wait(`document.querySelector('dialog.drawer[open]').getBoundingClientRect().right <= window.innerWidth`)
  await browser(['screenshot', artifact.replace(/\.json$/, '.png')])

  const line = (name) => lines.filter(([text]) => text.includes(name))
  const quantity = (name) => line(name).map(([, value]) => value)
  assert.deepEqual(
    { stock: quantity('Stock'), pasta: quantity('Pasta'), salt: quantity('Salt'), total: lines.length },
    { stock: ['1,500'], pasta: ['650'], salt: [null], total: 3 },
  )
  emit('every planned meal counts, across days and within one day', lines)
  emit('unmeasured ingredients stay one line and unplanned recipes stay out')
}
