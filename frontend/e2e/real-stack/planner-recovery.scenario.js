// Acceptance criteria: ../PLANNER-RECOVERY.md
export default async function scenario({ assert, browser, click, evaluate, wait, sql, userId, useSession, emit, artifact }) {
  const base = new URL(process.env.BETTER_AUTH_URL).origin
  const failed = []
  const check = async (name, run) => {
    try {
      await run()
      emit(name)
    } catch (error) {
      console.log(`FAILED CHECK ${name}: ${error.message}`)
      failed.push(name)
    }
  }
  const textButton = (scope, label) =>
    `[...document.querySelectorAll('${scope} button')].find(b => b.textContent.trim() === '${label}')`
  const press = async (scope, label) => {
    await wait(`${textButton(scope, label)}?.disabled === false`)
    await evaluate(`${textButton(scope, label)}.click(); true`)
  }
  const planner = async () => {
    await browser(['open', `${base}/weekly-menu-planner`])
    await wait(`Object.keys(document.querySelector('.planner-tools button') ?? {}).some(key => key.startsWith('__react'))`)
  }

  await sql`update recipe set name = 'Pizza 2' where name = 'Synthetic lunch'`
  await sql`insert into recipe (id, organization_id, created_by_user_id, name, slots, created_at, updated_at)
    select 'pizza-10', organization_id, created_by_user_id, 'Pizza 10', array['lunch']::text[], created_at, updated_at from recipe where name = 'Pizza 2'`
  await browser(['open', `${base}/api/auth/get-session`])
  await useSession(userId)
  // The JSON page has no Vite bootstrap. Load the app's client environment.
  await evaluate("import('/@vite/env').then(() => true)")
  await browser(['set', 'viewport', '1440', '900'])

  await check('a stale-week retry keeps the preview until it is replaced', async () => {
    const generate = await evaluate(`import('/src/features/weekly-menu/functions.ts').then(m => m.generateNextWeeklyMenu.url)`)
    await planner()
    await press('.planner-page', 'Plan week')
    await press('dialog.plan-week[open]', 'Generate menu')
    await wait(`!!document.querySelector('.planner-ai-preview')`)
    // The server sees a request for a week long gone: a real stale-week answer.
    await evaluate(`(() => {
      const monday = new Date()
      monday.setUTCDate(monday.getUTCDate() + ((8 - monday.getUTCDay()) % 7 || 7))
      const target = monday.toISOString().slice(0, 10)
      window.realFetch = window.fetch
      window.fetch = (url, init) => window.realFetch(url, String(url).includes(${JSON.stringify(generate)}) ? { ...init, body: init.body.replace(target, '2000-01-03') } : init)
      return true
    })()`)
    await press('.planner-ai-preview-actions', 'Generate another')
    await press('dialog[open]', 'Generate another')
    await wait(`!!${textButton('.planner-page', 'Review schedule and retry')}`)
    await evaluate('window.fetch = window.realFetch; true')
    await press('.planner-page', 'Review schedule and retry')
    await wait(`!!document.querySelector('dialog.plan-week[open]')`)
    await press('dialog.plan-week[open]', 'Cancel')
    await wait(`!document.querySelector('dialog.plan-week[open]')`)
    await wait(`!!document.querySelector('.planner-ai-preview')`)
  })

  // This week, saved, so that it has meals to open and days behind it.
  await evaluate(`(async () => {
    const { loadWeeklyMenu, saveWeeklyMenu } = await import('/src/features/weekly-menu/functions.ts')
    const { listRecipes } = await import('/src/features/recipes/functions.ts')
    const today = new Date()
    today.setUTCDate(today.getUTCDate() - ((today.getUTCDay() + 6) % 7))
    const { menu } = await loadWeeklyMenu({ data: { weekStart: today.toISOString().slice(0, 10) } })
    const dinner = (await listRecipes()).find((recipe) => recipe.name === 'Synthetic dinner')
    for (const day of Object.values(menu.days)) day.dinnerRecipeId = dinner.id
    await saveWeeklyMenu({ data: menu })
    return true
  })()`)

  await check('the meal picker lists Pizza 2 before Pizza 10', async () => {
    await planner()
    const lunches = `[...document.querySelectorAll('button[aria-label^="Lunch,"]')].at(-1)`
    await wait(`!!${lunches}`)
    await evaluate(`${lunches}.click(); true`)
    await wait(`document.querySelector('.meal-options')?.textContent.includes('Pizza 10')`)
    const text = await evaluate(`document.querySelector('.meal-options').textContent`)
    assert(text.indexOf('Pizza 2') < text.indexOf('Pizza 10'), text)
    await browser(['press', 'Escape'])
    await wait(`!document.querySelector('dialog[open]')`)
  })

  await check('a second toggle of past days keeps its transition', async () => {
    if (new Date().getUTCDay() === 1) return emit('skipped: no day is past on a Monday')
    await planner()
    await wait(`!!document.querySelector('.past-days-toggle')`)
    assert.equal(await evaluate(`(async () => {
      const toggle = document.querySelector('.past-days-toggle')
      const pause = () => new Promise((resolve) => setTimeout(resolve, 60))
      toggle.click()
      await pause()
      toggle.click()
      await pause()
      return 'pastDaysTransition' in document.documentElement.dataset
    })()`), true)
  })

  await check('the planner section names nothing that is missing', async () => {
    await planner()
    assert.equal(await evaluate(`[...document.querySelectorAll('[aria-labelledby]')].flatMap(e => e.getAttribute('aria-labelledby').split(' ')).filter(id => !document.getElementById(id)).join()`), '')
    await browser(['screenshot', artifact.replace(/\.json$/, '.png')])
  })

  assert.deepEqual(failed, [])
}
