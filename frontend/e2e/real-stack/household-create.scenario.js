export default async function scenario({
  assert, browser, evaluate, sql, userId, useSession, householdsForUser, emit,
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
  const rename = (name) => invoke('household', 'renameHousehold', { name })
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
}
