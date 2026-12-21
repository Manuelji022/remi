import { setTimeout } from 'node:timers/promises'

export default async function scenario({
  assert, browser, click, evaluate, wait, emit,
  householdsForUser, insertMembership, latestEmailOtp,
}) {
  const authUrl = new URL(process.env.BETTER_AUTH_URL)
  const base = authUrl.origin
  const ownerName = 'New Household Owner'
  const email = 'household-browser@example.invalid'
  const password = 'local-synthetic-password'
  const fill = (name, value) => browser(['find', 'label', name, 'fill', value, '--exact'])
  const on = (path) => wait(`location.pathname === '${path}'`)
  const openForm = async (page) => {
    await browser(['open', `${base}/es/${page}`])
    await wait("Object.keys(document.querySelector('form') ?? {}).some(key => key.startsWith('__react'))")
  }
  const signedInUserId = async () => {
    await on('/es/onboarding')
    const user = await evaluate("fetch('/api/auth/get-session').then(r => r.json()).then(session => session?.user)")
    assert.equal(user?.email, email)
    return user.id
  }
  const verifyEmail = async () => {
    await on('/es/two-factor')
    const deadline = Date.now() + 20000
    let otp
    do {
      otp = await latestEmailOtp()
      if (!otp) await setTimeout(50)
    } while (!otp && Date.now() < deadline)
    assert.match(otp ?? '', /^\d{6}$/)
    await fill('Código de verificación', otp)
    await browser(['find', 'role', 'checkbox', 'check', '--name', 'Recordar este navegador', '--exact'])
    await click('Verificar código')
  }
  const personalHousehold = async (userId, name) => {
    const rows = await householdsForUser(userId)
    assert.equal(rows.length, 1)
    const [household] = rows
    assert(household.id)
    assert.deepEqual(household, {
      id: household.id, name, slug: household.id, kind: 'personal', role: 'owner',
    })
    return household.id
  }

  const backfilled = await personalHousehold('pre-household-user', 'Existing User')
  emit('the migration gives the existing user one personal household with the owner role')

  await browser(['network', 'route', '**/__tsd/console-pipe/sse', '--abort'])
  await openForm('signup')
  await fill('Nombre', ownerName)
  await fill('Email', email)
  await fill('Contraseña', password)
  await click('Crear cuenta')
  await verifyEmail()
  const userId = await signedInUserId()
  const created = await personalHousehold(userId, ownerName)
  assert.notEqual(created, backfilled)
  emit('sign-up gives the new user one personal household with the owner role')

  const signOut = await evaluate("fetch('/api/auth/sign-out', {method:'POST', headers:{'content-type':'application/json'}, body:'{}'}).then(r => r.ok)")
  assert.equal(signOut, true)
  await openForm('login')
  await fill('Email', email)
  await fill('Contraseña', password)
  await click('Iniciar sesión')
  assert.equal(await signedInUserId(), userId)
  assert.equal(await personalHousehold(userId, ownerName), created)
  emit('sign-in preserves the same personal household')

  await assert.rejects(() => insertMembership(userId, backfilled), {
    code: '23505', constraint_name: 'member_user_id_uidx',
  })
  emit('the unique index prevents membership in a second household')

  const statuses = await evaluate(`Promise.all([
    fetch('/api/auth/organization/list'),
    fetch('/api/auth/organization/invite-member', { method: 'POST' }),
  ].map(request => request.then(response => response.status)))`)
  assert.deepEqual(statuses, [404, 404])
  emit('public HTTP requests cannot read or mutate organizations through Better Auth', {
    configuredAuthPath: authUrl.pathname, statuses,
  })
}
