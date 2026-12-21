// Real Better Auth endpoints, synthetic users, no outbound email or OAuth calls.
import postgres from 'postgres'

export default async function scenario({ assert, browser, click, evaluate, wait, emit }) {
  const base = process.env.BETTER_AUTH_URL
  const sql = postgres(process.env.DATABASE_URL, { max: 1 })
  const email = 'remembered-browser@example.invalid'
  const password = 'local-synthetic-password'
  const fill = (name, value) => browser(['find', 'label', name, 'fill', value, '--exact'])
  const on = (path) => wait(`location.pathname === '${path}'`)
  const open = async (path) => {
    await browser(['open', `${base}${path}`])
    if (/login|signup/.test(path)) {
      await wait("Object.keys(document.querySelector('form') ?? {}).some(key => key.startsWith('__react'))")
    }
  }
  const submitLogin = async () => {
    await fill('Email', email)
    await fill('Contraseña', password)
    await click('Iniciar sesión')
  }
  const logOut = async () => {
    assert.equal(await evaluate("fetch('/api/auth/sign-out', {method:'POST', headers:{'content-type':'application/json'}, body:'{}'}).then(r=>r.ok)"), true)
    assert.equal(await evaluate("fetch('/api/auth/get-session').then(r=>r.json())"), null)
    await open('/es/login')
  }
  const verify = async () => {
    await on('/es/two-factor')
    const deadline = Date.now() + 5000
    let otp
    do {
      const rows = await sql`select value from verification where identifier like '2fa-otp-%' and expires_at > now() order by created_at desc limit 1`
      otp = rows.length ? rows[0].value.split(':')[0] : undefined
      if (!otp) await new Promise((resolve) => setTimeout(resolve, 50))
    } while (!otp && Date.now() < deadline)
    assert.match(otp ?? '', /^\d{6}$/)
    await fill('Código de verificación', otp)
    await click('Verificar código')
    await on('/es/onboarding')
  }

  try {
    await browser(['network', 'route', '**/__tsd/console-pipe/sse', '--abort'])
    await open('/es/auth-complete')
    await on('/es/login')
    emit('post-OAuth route requires an actual authenticated session')

    for (const [page, label, destination, error] of [
      ['/login', 'Continue with Google', '/auth-complete', 'Could not continue with Google. Try again or use email and password.'],
      ['/es/signup', 'Continuar con Google', '/es/auth-complete', 'No se pudo continuar con Google. Inténtalo de nuevo o usa tu email y contraseña.'],
    ]) {
      await open(page)
      await wait(`Array.from(document.querySelectorAll('button')).some(button => button.textContent.trim() === ${JSON.stringify(label)})`)
      const { url, redirect } = await evaluate(`fetch('/api/auth/sign-in/social', {
        method:'POST', headers:{'content-type':'application/json'}, body:JSON.stringify({
          provider:'google', callbackURL:${JSON.stringify(destination)}, errorCallbackURL:${JSON.stringify(page)}
        })
      }).then(r=>r.json())`)
      assert.equal(redirect, true)
      const authorization = new URL(url)
      assert.equal(authorization.origin, 'https://accounts.google.com')
      assert.equal(authorization.searchParams.get('redirect_uri'), `${base}/api/auth/callback/google`)
      assert.equal(authorization.searchParams.get('code_challenge_method'), 'S256')
      const state = authorization.searchParams.get('state')
      assert(state)
      await open(`/api/auth/callback/google?${new URLSearchParams({ error: 'access_denied', state })}`)
      await on(page)
      await wait(`document.querySelector('[role=alert]')?.textContent.includes(${JSON.stringify(error)})`)
    }
    emit('Google authorization uses PKCE and cancellation returns to the original localized form')

    await open('/es/signup')
    await fill('Nombre', 'Synthetic Browser')
    await fill('Email', email)
    await fill('Contraseña', password)
    await click('Crear cuenta')
    await on('/es/two-factor')
    assert.equal(await evaluate("fetch('/api/auth/get-session').then(r=>r.json())"), null)
    await verify()
    assert.equal(await evaluate("fetch('/api/auth/get-session').then(r=>r.json()).then(s=>s.user.emailVerified)"), true)
    await open('/es/auth-complete')
    await on('/es/onboarding')
    emit('signup requires a code; verification establishes a verified session and localized onboarding')

    await logOut()
    await submitLogin()
    await on('/es/two-factor')
    await wait("Object.keys(document.querySelector('input[type=checkbox]') ?? {}).some(key => key.startsWith('__react'))")
    await browser(['find', 'role', 'checkbox', 'check', '--name', 'Recordar este navegador', '--exact'])
    await verify()
    emit('leaving remember unchecked requires another code; opting in verifies successfully')

    await logOut()
    await submitLogin()
    await on('/es/onboarding')
    emit('a remembered browser signs in again without a code after logout')

    const [{ id }] = await sql`select id from "user" where email = ${email}`
    const inserted = await sql`
      insert into recipe (id, organization_id, created_by_user_id, name, slots)
      select 'auth-test-recipe', organization_id, user_id, 'Synthetic recipe', ARRAY['lunch']::text[]
      from member where user_id = ${id}`
    assert.equal(inserted.count, 1)
    await open('/es/auth-complete')
    await on('/es/weekly-menu-planner')
    emit('post-OAuth route sends an authenticated account with recipes to the localized planner')

    await logOut()
    await sql`update verification set expires_at = now() - interval '1 minute' where identifier like 'trust-device-%' and value = ${id}`
    await submitLogin()
    await on('/es/two-factor')
    emit('a browser with expired trust still requires a code')
  } finally {
    await sql.end()
  }
}
