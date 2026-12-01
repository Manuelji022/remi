/* global browser, emit */
// Run this file's contents with agent_browser_code in the session launched
// with recipe-menu-consistency.init.js. It uses only synthetic auth/data.
const run = async (args, stdin) => {
  const result = await browser({ args, stdin, timeoutMs: 60000 })
  if (!result.success) {
    emit({ verdict: 'FAIL', args, error: result.error, data: result.data })
    throw new Error(`Browser step failed: ${args.join(' ')}`)
  }
  return result
}

const check = async (condition, message) =>
  run(
    ['eval', '--stdin'],
    `(() => {
      if (!(${condition})) throw new Error(${JSON.stringify(message)});
      return { verdict: 'PASS', check: ${JSON.stringify(message)} };
    })()`,
  )

// The header's Preferences button is disabled while a week loads or saves.
const openPreferences = async () => {
  await run([
    'wait',
    '--fn',
    `[...document.querySelectorAll('button')].some(button => button.textContent.trim().startsWith('Preferences') && !button.disabled)`,
  ])
  await run(['find', 'role', 'button', 'click', '--name', 'Preferences'])
}

const textButton = (scope, labels) =>
  `Array.from(${scope}.querySelectorAll('button')).find(button => ${JSON.stringify(labels)}.some(label => button.textContent.includes(label)))`
const dialog = 'document.querySelector("dialog[aria-labelledby=preferences-panel-title]")'
const saveButton = textButton(dialog, [
  'Save preferences',
  'Guardar preferencias',
])
const cancelButton = textButton(dialog, ['Cancel', 'Cancelar'])

await run(['wait', '--text', 'Assigned dinner'])
await run(['eval', '--stdin'], 'window.recipeConsistency.initialWeekHeader = document.querySelector(".planner-week-pill").textContent')
await run(['find', 'role', 'button', 'click', '--name', 'Next week', '--exact'])
await run([
  'wait',
  '--fn',
  `document.querySelector('.planner-week-pill')?.textContent !== window.recipeConsistency.initialWeekHeader && window.recipeConsistency.requests.filter(r=>r.kind==='menu-read').length >= 2`,
])
await openPreferences()
await run(['find', 'role', 'tab', 'click', '--name', 'My Recipes', '--exact'])
await check(
  `document.querySelector('#preferences-recipes-panel')?.innerText.includes('Cancel only discards schedule changes')`,
  'recipe persistence and cancel behavior are explained',
)

await run(['wait', '--fn', `document.querySelector('button[aria-label="Delete Assigned dinner"]') !== null`])
await run([
  'find',
  'role',
  'button',
  'click',
  '--name',
  'Delete Assigned dinner',
  '--exact',
])
await run(
  [
    'wait',
    '--fn',
    `window.recipeConsistency.requests.filter(r=>r.kind==='menu-read').length >= 2 && Object.values(window.recipeConsistency.menus)[0].days.Monday.dinnerRecipeId === null && document.querySelector('dialog[aria-labelledby=preferences-panel-title] .panel-drawer')?.getAttribute('aria-busy') === 'false' && document.querySelector('#preferences-recipes-tab[aria-selected=true]')?.innerText === 'My Recipes' && !${saveButton}.disabled`,
  ],
)

await run(['find', 'role', 'tab', 'click', '--name', 'Weekly Schedule', '--exact'])
await run([
  'click',
  '#preferences-schedule-panel .panel-day-card:first-child button[aria-pressed]:first-child',
])
await run(['find', 'role', 'button', 'click', '--name', 'Save preferences', '--exact'])
await run([
  'wait',
  '--fn',
  `document.body.innerText.includes('Preferences saved.') && window.recipeConsistency.posts.filter(post=>post.kind==='menu-save').at(-1)?.data.days.Monday.dinnerRecipeId === null`,
])

await openPreferences()
await run(['find', 'role', 'tab', 'click', '--name', 'My Recipes', '--exact'])
// The tab lists nothing until its own recipe read lands.
await run(['wait', '--text', 'Add recipe'])
await run(['find', 'role', 'button', 'click', '--name', 'Add recipe', '--exact'])
await run(['fill', 'input[name=recipeName]', 'Persistent recipe'])
await run(['find', 'role', 'checkbox', 'click', '--name', 'Dinner'])
await check(
  `document.querySelector('[data-testid=panel-add-recipe]').disabled`,
  'a recipe requires at least one meal',
)
await run(['find', 'role', 'checkbox', 'click', '--name', 'Lunch'])
await run(['find', 'role', 'checkbox', 'click', '--name', 'Dinner'])
await run(['eval', '--stdin'], 'window.recipeConsistency.holds.create = true')
await run(['find', 'role', 'button', 'click', '--name', 'Save recipe', '--exact'])
await run([
  'wait',
  '--fn',
  `Boolean(window.recipeConsistency.release.create) && window.recipeConsistency.posts.filter(post=>post.kind==='recipe-create').length === 1 && document.querySelector('dialog[aria-labelledby=preferences-panel-title] .panel-drawer')?.getAttribute('aria-busy') === 'true' && document.querySelector('dialog[aria-labelledby=preferences-panel-title] [data-testid=panel-add-recipe]')?.getAttribute('aria-disabled') === 'true' && ${cancelButton}.disabled && ${saveButton}.disabled`,
])
await run(
  ['eval', '--stdin'],
  'window.recipeConsistency.holds.create = false; window.recipeConsistency.release.create()',
)
await run([
  'wait',
  '--fn',
  `document.body.innerText.includes('Persistent recipe') && document.querySelector('dialog[aria-labelledby=preferences-panel-title] .panel-drawer')?.getAttribute('aria-busy') === 'false' && window.recipeConsistency.requests.filter(r=>r.kind==='menu-read').length >= 3`,
])
// The recipe sheet stays open for the next dish: empty name, focus back on it.
await run([
  'wait',
  '--fn',
  `document.activeElement?.name === 'recipeName' && document.activeElement.value === ''`,
])
await run(['fill', 'input[name=recipeName]', 'Entered recipe'])
await run(['press', 'Enter'])
await run([
  'wait',
  '--fn',
  `window.recipeConsistency.posts.filter(post=>post.kind==='recipe-create').length === 2 && document.activeElement?.name === 'recipeName' && document.activeElement.value === '' && document.activeElement.form.innerText.includes('“Entered recipe” saved')`,
])
await run(['find', 'role', 'button', 'click', '--name', 'Close', '--exact'])
await run(['find', 'role', 'button', 'click', '--name', 'Cancel', '--exact'])
await openPreferences()
await run(['find', 'role', 'tab', 'click', '--name', 'My Recipes', '--exact'])
await run([
  'wait',
  '--fn',
  `window.recipeConsistency.posts.filter(post=>post.kind==='recipe-create').length === 2 && [...document.querySelectorAll('.panel-recipe-card h4')].some(node=>node.textContent==='Persistent recipe')`,
])
await check(
  `window.recipeConsistency.posts.find(post=>post.kind==='recipe-create').data.slots.join() === 'lunch,dinner' && [...document.querySelectorAll('.panel-recipe-card')].some(card=>card.textContent.includes('Persistent recipe') && card.textContent.includes('Lunch and dinner'))`,
  'both meal choices are saved and displayed as one recipe',
)
await run(['find', 'role', 'button', 'click', '--name', 'Edit Entered recipe', '--exact'])
await run(['wait', '--fn', `document.querySelector('dialog[open] input[name=recipeName]')?.value === 'Entered recipe' && [...document.querySelectorAll('dialog[open] .recipe-slot-input')].every(input => input.checked)`])
await run(['find', 'role', 'checkbox', 'click', '--name', 'Lunch'])
await run(['find', 'role', 'button', 'click', '--name', 'Save changes', '--exact'])
await run(['wait', '--fn', `window.recipeConsistency.posts.find(post=>post.kind==='recipe-update')?.data.slots.join() === 'dinner' && !document.querySelector('input[name=recipeName]')`])

emit({
  verdict: 'PASS',
  scenarios: [
    'immediate recipe persistence note',
    'assigned recipe deletion refreshes menu and names before writes',
    'schedule save omits deleted recipe ID',
    'pending create is single-submit and blocks conflicting actions',
    'sheet stays open after a save and refocuses the empty name field',
    'one recipe can be saved as both meals and requires at least one meal',
    'the meal types of an existing recipe can be edited',
    'Enter saves the next recipe',
    'cancel retains created recipe',
  ],
  posts: await run(
    ['eval', '--stdin'],
    `window.recipeConsistency.posts.map(post=>({kind:post.kind,name:post.data.name,deletedId:post.data.id,scheduledDinnerId:post.data.days?.Monday?.dinnerRecipeId}))`,
  ),
})
