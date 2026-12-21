export default async function scenario({
  assert, browser, evaluate, sql, userId, useSession, householdsForUser, emit,
}) {
  const legacyUser = 'legacy-owner'
  const legacyHousehold = 'legacy-household'
  const legacyWeek = '2026-09-28'
  const weekStart = '2030-01-07'
  const [ownerHousehold] = await householdsForUser(userId)

  const [legacy] = await sql`
    select r.organization_id, r.created_by_user_id, i.name as ingredient,
      w.organization_id as menu_household, count(*)::int as days
    from recipe r
    join recipe_ingredient i on i.recipe_id = r.id
    join weekly_menu_day d on d.lunch_recipe_id = r.id
    join weekly_menu w on w.id = d.weekly_menu_id
    where r.id = 'legacy-recipe' and w.id = 'legacy-week'
      and d.organization_id = w.organization_id
    group by r.id, i.name, w.id`
  assert.deepEqual(legacy, {
    organization_id: legacyHousehold,
    created_by_user_id: legacyUser,
    ingredient: 'Rice',
    menu_household: legacyHousehold,
    days: 7,
  })
  emit('migration preserves the data of a user with a membership', legacy)

  const households = await householdsForUser('missing-membership')
  assert.equal(households.length, 1)
  const [backfilled] = households
  assert.notEqual(backfilled.id, legacyHousehold)
  assert.notEqual(backfilled.id, ownerHousehold.id)
  assert.deepEqual(backfilled, {
    id: backfilled.id, slug: backfilled.id, name: 'Missing Membership', kind: 'personal', role: 'owner',
  })
  const [kept] = await sql`
    select r.organization_id, r.created_by_user_id,
      w.organization_id as menu_household, count(*)::int as days
    from recipe r
    join weekly_menu_day d on d.lunch_recipe_id = r.id
    join weekly_menu w on w.id = d.weekly_menu_id
    where r.id = 'repaired-recipe' and w.id = 'repaired-week'
      and d.organization_id = w.organization_id
    group by r.id, w.id`
  assert.deepEqual(kept, {
    organization_id: backfilled.id,
    created_by_user_id: 'missing-membership',
    menu_household: backfilled.id,
    days: 7,
  })
  emit('migration gives a user without a membership a personal household that keeps their data')

  await browser(['open', new URL('/api/auth/get-session', process.env.BETTER_AUTH_URL).href])
  // The JSON page has no Vite bootstrap. Load the app's client environment.
  await evaluate("import('/@vite/env').then(() => true)")
  const invoke = (feature, name, data) =>
    evaluate(`(async () => {
      const fn = (await import('/src/features/${feature}/functions.ts'))[${JSON.stringify(name)}]
      try { return { value: await fn(${JSON.stringify({ data })}) } }
      catch (error) { return { error: error.message } }
    })()`)
  const recipes = (name, data) => invoke('recipes', name, data)
  const menus = (name, data) => invoke('weekly-menu', name, data)
  const read = async (result) => {
    const { error, value } = await result
    assert.equal(error, undefined)
    return value
  }
  const input = {
    name: 'Owner lunch',
    slots: ['lunch'],
    ingredients: [{ name: 'Beans', quantity: 100, unit: 'g' }],
  }
  const catalog = () => read(recipes('listRecipes'))
  const loadWeek = (start = weekStart) => read(menus('loadWeeklyMenu', { weekStart: start }))
  const placeLunch = (menu, id) => ({
    ...menu, days: { ...menu.days, Monday: { ...menu.days.Monday, lunchRecipeId: id } },
  })
  const save = async (recipe) => {
    const menu = placeLunch((await loadWeek()).menu, recipe.id)
    assert.equal((await read(menus('saveWeeklyMenu', menu))).hasSavedMenu, true)
    return menu
  }
  // Generation returns the catalog it read as recipeNames and saves nothing.
  const assertGeneratesFromOwnCatalog = async () => {
    const targetWeekStart = await evaluate(`import('/src/features/weekly-menu/ai-schedule.ts')
      .then(({ nextCalendarWeekStart }) => nextCalendarWeekStart(new Date(), 'UTC'))`)
    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
    const generated = await read(menus('generateNextWeeklyMenu', {
      targetWeekStart,
      timeZone: 'UTC',
      schedule: Object.fromEntries(days.map((day) => [day, { context: null, scope: 'both' }])),
    }))
    assert.equal(generated.ok, true)
    const ownIds = (await catalog()).map((recipe) => recipe.id)
    assert.deepEqual(Object.keys(generated.recipeNames).sort(), [...ownIds].sort())
    const assigned = Object.values(generated.menu.days)
      .flatMap((day) => [day.lunchRecipeId, day.dinnerRecipeId])
      .filter(Boolean)
    assert(assigned.length > 0)
    assert(assigned.every((id) => ownIds.includes(id)))
  }
  const selectUser = async (id) => {
    await useSession(id)
    assert.equal(await evaluate("fetch('/api/auth/get-session').then(r => r.json()).then(session => session?.user.id)"), id)
  }

  await selectUser(userId)
  assert.equal((await loadWeek(legacyWeek)).hasSavedMenu, false)
  const ownerRecipe = await read(recipes('createRecipe', input))
  const ownerCatalog = await catalog()
  assert.deepEqual(ownerCatalog.map(recipe => recipe.name).sort(), ['Owner lunch', 'Synthetic dinner', 'Synthetic lunch'])
  const ownerMenu = await save(ownerRecipe)

  await selectUser(legacyUser)
  await sql`update "session" set active_organization_id = ${ownerHousehold.id} where user_id = ${legacyUser}`
  assert.deepEqual((await loadWeek(legacyWeek)).recipeNames, { 'legacy-recipe': 'Legacy lunch' })
  assert.equal((await loadWeek()).hasSavedMenu, false)
  const secondRecipe = await read(recipes('createRecipe', { ...input, name: 'Second lunch' }))
  const secondMenu = await save(secondRecipe)
  assert.deepEqual((await catalog()).map(recipe => recipe.name).sort(), ['Legacy lunch', 'Second lunch'])
  assert.deepEqual(await loadWeek(), {
    menu: secondMenu, recipeNames: { [secondRecipe.id]: secondRecipe.name }, hasSavedMenu: true,
  })
  const writes = await sql`
    select organization_id, created_by_user_id from recipe
    where id in (${ownerRecipe.id}, ${secondRecipe.id}) order by name`
  assert.deepEqual([...writes], [
    { organization_id: ownerHousehold.id, created_by_user_id: userId },
    { organization_id: legacyHousehold, created_by_user_id: legacyUser },
  ])
  emit('both households save and read their own recipes and calendar week despite a stale active organization')
  await assertGeneratesFromOwnCatalog()

  const foreignCalls = await Promise.all([
    menus('saveWeeklyMenu', placeLunch(secondMenu, ownerRecipe.id)),
    recipes('updateRecipe', { ...input, id: ownerRecipe.id, name: 'Changed lunch' }),
    recipes('deleteRecipe', { id: ownerRecipe.id }),
  ])
  assert.deepEqual(foreignCalls, Array.from({ length: 3 }, () => ({ error: 'Recipe not found' })))
  assert.deepEqual((await loadWeek()).menu, secondMenu)
  await selectUser(userId)
  assert.deepEqual(await catalog(), ownerCatalog)
  assert.deepEqual((await loadWeek()).menu, ownerMenu)
  await assertGeneratesFromOwnCatalog()
  emit('each household generates a menu from only its own recipes')
  emit('calls using a recipe ID from another household fail and both saved weeks remain intact')

  await selectUser(legacyUser)
  await sql`delete from member where user_id = ${legacyUser}`
  assert.deepEqual(await householdsForUser(legacyUser), [])
  assert.deepEqual(await evaluate(`(async () => {
    const { listRecipes } = await import('/src/features/recipes/functions.ts')
    return Promise.all([listRecipes(), listRecipes()])
  })()`), [[], []])
  const memberships = await householdsForUser(legacyUser)
  assert.equal(memberships.length, 1)
  const [repaired] = memberships
  assert.notEqual(repaired.id, legacyHousehold)
  assert.notEqual(repaired.id, ownerHousehold.id)
  assert.deepEqual(repaired, {
    id: repaired.id, slug: repaired.id, name: 'Legacy Owner', kind: 'personal', role: 'owner',
  })
  assert.equal((await loadWeek()).hasSavedMenu, false)
  assert.deepEqual(await householdsForUser(legacyUser), memberships)
  emit('concurrent requests repair a missing membership once and use the fresh personal household')
}
