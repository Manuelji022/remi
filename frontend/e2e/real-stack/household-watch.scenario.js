// Acceptance criteria: ../HOUSEHOLD-WATCH.md
export default async function scenario({ assert, browser, evaluate, wait, sql, userId, useSession, emit, artifact }) {
  const base = new URL(process.env.BETTER_AUTH_URL).origin
  await browser(['open', `${base}/api/auth/get-session`])
  await useSession(userId)
  // The JSON page has no Vite bootstrap. Load the app's client environment.
  await evaluate("import('/@vite/env').then(() => true)")

  // A saved week, so the planner has something of this household's to show.
  const seeded = await evaluate(`(async () => {
    const { loadWeeklyMenu, saveWeeklyMenu } = await import('/src/features/weekly-menu/functions.ts')
    const { listRecipes } = await import('/src/features/recipes/functions.ts')
    const { getHousehold } = await import('/src/features/household/functions.ts')
    const today = new Date()
    today.setUTCDate(today.getUTCDate() - ((today.getUTCDay() + 6) % 7))
    const { menu } = await loadWeeklyMenu({ data: { weekStart: today.toISOString().slice(0, 10) } })
    const lunch = (await listRecipes()).find((recipe) => recipe.name === 'Synthetic lunch')
    for (const day of Object.values(menu.days)) day.lunchRecipeId = lunch.id
    await saveWeeklyMenu({ data: menu })
    return { url: getHousehold.url }
  })()`)
  const shows = `document.querySelector('main')?.textContent.includes('Synthetic lunch')`

  await browser(['set', 'viewport', '1440', '900'])
  const pattern = `${base}${seeded.url}*`
  await browser(['network', 'route', pattern, '--abort'])
  await browser(['open', `${base}/weekly-menu-planner`])
  await wait(shows)

  await sql`insert into organization (id, name, slug, kind, created_at) values ('casa-b', 'Casa B', 'casa-b', 'household', now())`
  await sql`delete from member where user_id = ${userId}`
  await sql`insert into member (id, user_id, organization_id, role, created_at) values ('m-casa-b', ${userId}, 'casa-b', 'member', now())`
  await browser(['network', 'unroute', pattern])
  await evaluate("window.dispatchEvent(new Event('focus')); true")

  await wait(`!(${shows})`)
  await browser(['screenshot', artifact.replace(/\.json$/, '.png')])
  assert.equal(await evaluate(shows), false)
  emit('the week of the household left behind is gone once the household can be read')
}
