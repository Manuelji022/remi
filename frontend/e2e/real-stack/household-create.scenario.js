import { mkdir } from 'node:fs/promises'

export default async function scenario({
  assert, browser, evaluate, wait, click, sql, userId, useSession, householdsForUser,
  withSessionTableHidden, emit, artifact,
}) {
  const otherUser = 'household-other'
  const [initial] = await householdsForUser(userId)

  await browser(['open', new URL('/api/auth/get-session', process.env.BETTER_AUTH_URL).href])
  // The JSON page has no Vite bootstrap. Load the app's client environment.
  await evaluate("import('/@vite/env').then(() => true)")
  // Server function errors do not carry the HTTP status, so read it from fetch.
  const invoke = (feature, name, data) =>
    evaluate(`(async () => {
      const fn = (await import('/src/features/${feature}/functions.ts'))[${JSON.stringify(name)}]
      let status
      const observed = async (...args) => {
        const response = await fetch(...args)
        status = response.status
        return response
      }
      try { return { value: await fn({ data: ${JSON.stringify(data)}, fetch: observed }) } }
      catch (error) { return { error: error.message, status } }
    })()`)
  const read = async (result) => {
    const { error, value } = await result
    assert.equal(error, undefined)
    return value
  }
  const get = () => read(invoke('household', 'getHousehold'))
  const create = (name) => invoke('household', 'createHousehold', { name })
  const rename = async (name) =>
    invoke('household', 'renameHousehold', { name, householdId: (await get()).id })
  const recipeNames = async () =>
    (await read(invoke('recipes', 'listRecipes'))).map((recipe) => recipe.name).sort()
  // The rejection must be about the name, not any other failure.
  const invalidName = async (result, code) => {
    const { error } = await result
    assert.deepEqual(
      JSON.parse(error).map((issue) => [issue.code, issue.path]),
      [[code, ['name']]],
    )
  }
  const invalidNames = [
    ['', 'invalid_format'],
    ['   ', 'invalid_format'],
    ['\u200B\u200D\u2060', 'invalid_format'],
    [' \u200B ', 'invalid_format'],
    ['x'.repeat(61), 'too_big'],
  ]
  const exists = { error: 'household_exists', status: 409 }
  const notCreated = { error: 'household_not_created', status: 409 }
  const selectUser = async (id) => {
    await useSession(id)
    assert.equal(await evaluate("fetch('/api/auth/get-session').then(r => r.json()).then(session => session?.user.id)"), id)
  }

  await selectUser(userId)
  const owner = {
    userId, name: 'Synthetic E2E', email: 'real-stack@example.invalid', role: 'owner',
  }
  const personal = await get()
  assert.deepEqual(personal, {
    id: initial.id, name: initial.name, kind: 'personal', role: 'owner', members: [owner],
  })
  const recipes = await recipeNames()
  assert(recipes.length > 0)
  assert.deepEqual(await rename('Too early'), notCreated)
  assert.deepEqual(await get(), personal)
  emit('a new user owns a personal household that cannot be renamed', personal)

  for (const [name, code] of invalidNames) await invalidName(create(name), code)
  assert.deepEqual(await get(), personal)

  const created = await read(create('  Casa Martínez '))
  const household = { ...personal, name: 'Casa Martínez', kind: 'household' }
  assert.deepEqual(created, household)
  assert.deepEqual(await get(), household)
  assert.deepEqual(await recipeNames(), recipes)
  emit('creating a household trims the name and keeps the organization and recipes', { created, recipes })

  assert.deepEqual(await create('Another name'), exists)
  assert.deepEqual(await get(), household)
  emit('a second create returns 409 household_exists and keeps the name')

  for (const [name, code] of invalidNames) await invalidName(rename(name), code)
  assert.deepEqual(await get(), household)
  const longest = 'x'.repeat(60)
  assert.equal((await read(rename(longest))).name, longest)
  const renamed = await read(rename(' Casa Nueva '))
  assert.deepEqual(renamed, { ...household, name: 'Casa Nueva' })
  emit('rename trims and accepts 60 characters; invalid names change nothing', renamed)

  await sql`insert into "user" (id, name, email) values (${otherUser}, 'Other User', 'household-other@example.invalid')`
  await selectUser(otherUser)
  const other = await get()
  const otherMember = {
    userId: otherUser, name: 'Other User', email: 'household-other@example.invalid',
  }
  assert.notEqual(other.id, household.id)
  assert.deepEqual(other, {
    id: other.id, name: 'Other User', kind: 'personal', role: 'owner',
    members: [{ ...otherMember, role: 'owner' }],
  })
  emit("another user's household is unaffected", { kind: other.kind, name: other.name })

  const race = await evaluate(`(async () => {
    const { createHousehold } = await import('/src/features/household/functions.ts')
    const results = await Promise.allSettled(['First', 'Second'].map((name) => createHousehold({ data: { name } })))
    return results.map((r) => r.status === 'fulfilled' ? { name: r.value.name } : { error: r.reason.message })
  })()`)
  assert.equal(race.filter((result) => result.error === 'household_exists').length, 1)
  const [winner] = race.filter((result) => result.name)
  assert.equal((await get()).name, winner.name)
  emit('concurrent creates succeed exactly once')

  // Invitations do not exist yet: join the first household directly, with an
  // earlier date than the owner's to prove the owner is still listed first.
  await sql`delete from organization where id = ${other.id}`
  await sql`insert into member (id, user_id, organization_id, role, created_at) values ('household-other-member', ${otherUser}, ${household.id}, 'member', '2000-01-01')`
  const joined = await read(rename('Casa Compartida'))
  assert.deepEqual(joined, {
    ...household, name: 'Casa Compartida', role: 'member',
    members: [owner, { ...otherMember, role: 'member' }],
  })
  await selectUser(userId)
  assert.deepEqual(await get(), { ...joined, role: 'owner' })
  emit('any member can rename; the owner is listed first', joined.members)

  await ui()

  async function ui() {
    // Back to a personal household, so the UI walks the whole path.
    await sql`delete from member where id = 'household-other-member'`
    await sql`update organization set kind = 'personal', name = 'Synthetic E2E' where id = ${household.id}`

    const base = new URL(process.env.BETTER_AUTH_URL).origin
    const shots = new URL('household-create/', `file://${artifact}`).pathname
    await mkdir(shots, { recursive: true })
    const sizes = { desktop: ['1440', '900'], phone: ['375', '812'] }
    const viewport = (size) => browser(['set', 'viewport', ...size])
    const visit = (path) => browser(['open', base + path])
    const heading = (name) =>
      wait(`document.querySelector('main h1')?.textContent === ${JSON.stringify(name)}`)
    const fill = (label, value) => browser(['find', 'label', label, 'fill', value])
    const focused = () =>
      evaluate("document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.name")
    const plannerReady = async () => {
      await wait("!!document.querySelector('.planner-week-nav') && !document.querySelector('.ghost-week-loading')")
      await browser(['wait', '1500'])
    }
    const overflows = () => evaluate('document.documentElement.scrollWidth > innerWidth')
    const openAccountMenu = async (locale = 'en') => {
      await click(`${locale === 'es' ? 'Cuenta' : 'Account'}, Synthetic E2E`)
      await wait("!!document.querySelector('.menu:popover-open')")
      await browser(['wait', '400'])
    }
    // The detail line is read on each open, so wait for the expected text.
    const menuDetail = async (text) => {
      await wait(`document.querySelector('.menu:popover-open .menu-item-detail')?.textContent === ${JSON.stringify(text)}`)
      return evaluate(`(() => {
        const detail = document.querySelector('.menu:popover-open .menu-item-detail')
        const menu = detail.closest('.menu')
        return {
          truncated: detail.scrollWidth > detail.clientWidth,
          overflows: document.documentElement.scrollWidth > innerWidth,
          scrolls: menu.scrollHeight > menu.clientHeight,
        }
      })()`)
    }
    const shoot = async (name, path, ready) => {
      for (const locale of ['en', 'es'])
        for (const [device, size] of Object.entries(sizes)) {
          await viewport(size)
          await visit(locale === 'es' ? `/es${path}` : path)
          await ready(locale)
          await evaluate('document.fonts.ready.then(() => true)')
          await browser(['screenshot', `${shots}${name}-${locale}-${device}.png`])
        }
    }
    const planner = '/weekly-menu-planner'
    const widths = [['320', '700'], sizes.phone, sizes.desktop]

    await selectUser(userId)
    for (const size of widths) {
      await viewport(size)
      await visit(planner)
      await plannerReady()
      assert.equal(await evaluate("!!document.querySelector('.planner-household')"), false)
      assert(!(await overflows()))
    }
    await viewport(sizes.desktop)
    await openAccountMenu()
    await menuDetail('Share recipes and menus')
    emit('the planner shows nothing about the household; a personal household is offered in the account menu')

    await browser(['find', 'role', 'menuitem', 'click', '--name', 'Household Share recipes and menus', '--exact'])
    await heading('Create your household')
    assert.equal(await evaluate('location.pathname'), '/household')
    await shoot('personal', '/household', (locale) =>
      heading(locale === 'es' ? 'Crea tu hogar' : 'Create your household'))

    await viewport(sizes.desktop)
    await visit('/household')
    await heading('Create your household')
    // Zero-width only: trim() would keep it, the shared parser does not.
    await fill('Household name', '\u200B\u200D')
    await click('Create household')
    await wait("document.querySelector('[name=householdName]').getAttribute('aria-invalid') === 'true'")
    assert.equal(await evaluate("document.querySelector('.field-error').textContent"), 'Enter a name for your household.')
    assert.equal((await householdsForUser(userId))[0].kind, 'personal')
    // Another tab creates it first, while this form is still open.
    await read(create('Casa Primera'))
    await fill('Household name', 'Casa Segunda')
    await click('Create household')
    await heading('Casa Primera')
    assert.equal(
      await evaluate("document.querySelector('[role=alert]').textContent"),
      "Your household had already been created, so this name wasn't saved.",
    )
    await wait("document.activeElement?.getAttribute('aria-label') === 'Rename household'")
    emit('a create that lost to another tab keeps its message on the household view')

    await sql`update organization set kind = 'personal', name = 'Synthetic E2E' where id = ${household.id}`
    await viewport(sizes.phone)
    await visit('/household')
    await heading('Create your household')
    const titleTop = () =>
      evaluate("document.querySelector('.page-header-title').getBoundingClientRect().top")
    const titleWithoutAction = await titleTop()
    await fill('Household name', 'Casa Martínez')
    await click('Create household')
    await heading('Casa Martínez')
    await wait("document.activeElement?.getAttribute('aria-label') === 'Rename household'")
    assert.equal(
      await evaluate("document.querySelector('main [role=status]').textContent"),
      'Casa Martínez was created.',
    )
    // The pending frame has no action either, so this is its title's place.
    assert.equal(await titleTop(), titleWithoutAction)
    await viewport(sizes.desktop)
    emit('the account menu leads to the page, which refuses an invisible name, creates the household, moves focus and announces it')

    await click('Rename household')
    assert.equal(await focused(), 'householdName')
    await click('Cancel')
    assert.equal(await focused(), 'Rename household')
    await click('Rename household')
    await fill('Household name', 'Casa Nueva')
    await withSessionTableHidden(async () => {
      await click('Save name')
      await wait("!!document.querySelector('[role=alert]')")
    })
    assert.equal(await evaluate("document.querySelector('[name=householdName]').value"), 'Casa Nueva')
    assert.equal((await householdsForUser(userId))[0].name, 'Casa Martínez')
    await click('Save name')
    await heading('Casa Nueva')
    assert.equal(await focused(), 'Rename household')
    assert.equal(
      await evaluate("document.querySelector('main [role=status]').textContent"),
      'Casa Martínez was created.',
    )
    emit('rename keeps focus, reports a failed save without losing the input, then saves')

    await browser(['reload'])
    await heading('Casa Nueva')
    await shoot('household', '/household', () => heading('Casa Nueva'))
    emit('a reload keeps the household')

    for (const size of widths) {
      await viewport(size)
      await visit(planner)
      await plannerReady()
      assert.equal(await evaluate("!!document.querySelector('.planner-household')"), false)
      await openAccountMenu()
      const shown = await menuDetail('Casa Nueva')
      assert(!shown.overflows)
      // Every entry, sign out included, shows without scrolling the menu.
      if (size !== widths[0]) assert(!shown.scrolls)
    }
    await shoot('planner', planner, async (locale) => {
      await plannerReady()
      await openAccountMenu(locale)
      await menuDetail('Casa Nueva')
    })
    emit('the planner stays bare; the account menu names the household at every width')

    // Renamed in another tab while this page stays open: the next open reads it.
    await viewport(sizes.desktop)
    await visit(planner)
    await plannerReady()
    await sql`update organization set name = 'Casa Otra' where id = ${household.id}`
    await openAccountMenu()
    await menuDetail('Casa Otra')
    await sql`update organization set name = 'Casa Nueva' where id = ${household.id}`
    emit('opening the menu picks up a rename made elsewhere')

    await browser(['press', 'Escape'])
    await openAccountMenu()
    await menuDetail('Casa Nueva')
    await browser(['find', 'role', 'menuitem', 'click', '--name', 'Household Casa Nueva', '--exact'])
    await heading('Casa Nueva')
    assert.equal(await evaluate('location.pathname'), '/household')
    emit('the menu entry leads to the household page')

    const longName = 'x'.repeat(60)
    await sql`update organization set name = ${longName} where id = ${household.id}`
    await viewport(widths[0])
    await visit(planner)
    await plannerReady()
    await openAccountMenu()
    const long = await menuDetail(longName)
    assert(long.truncated && !long.overflows)
    await visit('/household')
    await heading(longName)
    assert(!(await overflows()))
    emit('a 60 character name truncates in the menu and wraps on the page at 320px')
  }
}

