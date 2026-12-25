// Real server, migrations and signed post-OTP session; no auth/network mocks.
export default async function scenario({
  assert,
  browser,
  evaluate,
  wait: waitFor,
  click,
  open,
  emit,
  artifact,
}) {
  const wait = (condition) => waitFor(`Boolean(${condition})`)
  // Repeated documents leave devtools console SSE connections open in this
  // Chromium harness and exhaust its per-origin pool. Only that development
  // console stream is blocked; all auth and application requests stay real.
  await browser(['network', 'route', '**/__tsd/console-pipe/sse', '--abort'])
  await open('ok', 'Plan week')
  const base = await evaluate('location.origin')
  const { cookies } = await browser(['cookies'])
  const sessionCookie = cookies.find((cookie) => cookie.name.endsWith('session_token'))
  assert(sessionCookie, 'harness installed its signed session')
  const setSession = (value) => browser([
    'cookies', 'set', sessionCookie.name, value, '--url', base, '--httpOnly',
  ])
  // The loading placeholders share these classes but hold an inert frame.
  const privateContent = '.planner-shell:not(:has(> [inert])), .onboarding-main:not([inert] ~ .onboarding-main)'
  const assertPrivateHidden = async () => {
    assert.equal(await evaluate(`!!document.querySelector('${privateContent}')`), false)
  }
  const clientNavigate = async (path) => {
    // TanStack wraps pushState and notifies its mounted history subscribers.
    await wait("Object.keys(document.querySelector('a') ?? {}).some(key => key.startsWith('__react'))")
    await evaluate(`history.pushState({ __TSR_key: crypto.randomUUID(), __TSR_index: (history.state?.__TSR_index ?? 0) + 1 }, '', ${JSON.stringify(path)}); true`)
  }
  const observePrivate = async () => evaluate(`(() => {
    window.privateRendered = false;
    window.authOnlyObserver?.disconnect();
    window.authOnlyObserver = new MutationObserver(() => {
      if (document.querySelector('${privateContent}')) window.privateRendered = true;
    });
    window.authOnlyObserver.observe(document.body, { childList: true, subtree: true });
    return true;
  })()`)

  // HTTP redirects are enforced before any private HTML can be sent.
  for (const prefix of ['', '/es']) {
    for (const page of ['/weekly-menu-planner', '/onboarding']) {
      for (const cookie of ['', `${sessionCookie.name}=${sessionCookie.value}tampered`]) {
        const response = await fetch(`${base}${prefix}${page}`, {
          redirect: 'manual', headers: cookie ? { cookie } : {},
        })
        assert.equal(response.status, 307)
        assert.equal(new URL(response.headers.get('location'), base).pathname, `${prefix}/login`)
        assert.doesNotMatch(await response.text(), /class="(?:planner-shell|onboarding-main)"/)
      }
    }
  }
  emit('EN/ES planner and onboarding reject missing and invalid server sessions before sending private HTML')

  await browser(['cookies', 'clear'])
  await browser(['open', `${base}/login`])
  await wait("document.querySelector('input[name=email]') && Object.keys(document.querySelector('form')).some(key => key.startsWith('__react'))")
  const legacyState = {
    savedPreferences: {
      dayContexts: {}, planningScopes: {},
      customRecipes: [{ name: 'Legacy auth-only lentils', slot: 'lunch', ingredients: [] }],
    },
  }
  await evaluate(`localStorage.setItem('remi:weekly-menu-planner:state', ${JSON.stringify(JSON.stringify(legacyState))}); true`)
  for (const prefix of ['', '/es']) {
    for (const page of ['/weekly-menu-planner', '/onboarding']) {
      await browser(['open', `${base}${prefix}${page}`])
      await wait(`location.pathname === '${prefix}/login' && Object.keys(document.querySelector('form') ?? {}).some(key => key.startsWith('__react'))`)
      await assertPrivateHidden()
      await observePrivate()
      await clientNavigate(`${prefix}${page}`)
      await wait(`location.pathname === '${prefix}/login'`)
      assert.equal(await evaluate('window.privateRendered'), false)
      await assertPrivateHidden()
    }
  }
  assert.deepEqual(await evaluate("JSON.parse(localStorage.getItem('remi:weekly-menu-planner:state'))"), legacyState)
  emit('anonymous direct visits and client navigation land on localized login without rendering private content or consuming browser recipes')

  // The client has seen null; installing a valid post-OTP cookie must let the
  // server guard and mounted boundary recover without changing auth routing.
  await setSession(sessionCookie.value)
  await clientNavigate('/weekly-menu-planner')
  await wait("document.querySelector('.planner-generate:not(:disabled)')")
  await wait("!JSON.parse(localStorage.getItem('remi:weekly-menu-planner:state')).savedPreferences.customRecipes")
  await browser(['open', `${base}/onboarding?step=recipes`])
  await wait("document.querySelector('.onboarding-main')?.innerText.includes('Legacy auth-only lentils')")
  assert.equal(await evaluate("document.querySelector('.onboarding-main').innerText.split('Legacy auth-only lentils').length - 1"), 1)
  await browser(['reload'])
  await wait("document.querySelector('.onboarding-main')?.innerText.includes('Legacy auth-only lentils')")
  assert.equal(await evaluate("document.querySelector('.onboarding-main').innerText.split('Legacy auth-only lentils').length - 1"), 1)
  emit('valid session recovers from stale anonymous client state and imports the legacy browser recipe exactly once into the account')

  for (const prefix of ['', '/es']) {
    try {
      await browser(['open', `${base}${prefix}/weekly-menu-planner`])
      await wait("document.querySelector('.planner-shell')")
      emit(`authenticated ${prefix || 'en'} planner direct visit`)
      await clientNavigate(`${prefix}/onboarding?step=recipes`)
      await wait("document.querySelector('.onboarding-main')?.innerText.includes('Legacy auth-only lentils')")
      emit(`authenticated ${prefix || 'en'} onboarding client navigation`)
      await browser(['open', `${base}${prefix}/onboarding?step=recipes`])
      await wait("document.querySelector('.onboarding-main')?.innerText.includes('Legacy auth-only lentils')")
      emit(`authenticated ${prefix || 'en'} onboarding direct visit`)
      await clientNavigate(`${prefix}/weekly-menu-planner`)
      await wait("document.querySelector('.planner-shell')")
      emit(`authenticated ${prefix || 'en'} planner client navigation`)
    } catch (error) {
      emit('navigation failure diagnostic', {
        state: await evaluate("({path:location.pathname, ready:document.readyState, busy:document.querySelector('.header-auth')?.getAttribute('aria-busy')})"),
        errors: await browser(['errors']),
        session: await evaluate("fetch('/api/auth/get-session').then(r=>r.json()).then(s=>s?.user.id??null)"),
        clientStore: await evaluate("(async()=>{const {authClient}=await import('/src/features/auth/auth-client.ts');const s=authClient.$store.atoms.session.get();return {pending:s.isPending,refetching:s.isRefetching,error:s.error?.message,user:s.data?.user.id};})()"),
      })
      throw error
    }
  }
  emit('authenticated direct visits and client navigation render both private routes in EN/ES')

  await wait("document.querySelector('.planner-generate:not(:disabled)')")
  await click('Planificar semana')
  await wait("document.querySelector('.plan-week-table')")
  await evaluate(`(() => {
    document.querySelector('.plan-week-table').dataset.sessionCheck = 'preserved';
    window.authOnlySessionChecks = 0;
    window.authOnlyPerformanceObserver = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (new URL(entry.name).pathname === '/api/auth/get-session') window.authOnlySessionChecks++;
      }
    });
    window.authOnlyPerformanceObserver.observe({ entryTypes: ['resource'] });
    document.dispatchEvent(new Event('visibilitychange'));
    return true;
  })()`)
  await wait("window.authOnlySessionChecks > 0")
  await evaluate("window.authOnlyPerformanceObserver.disconnect(); true")
  assert.equal(await evaluate("document.querySelector('.plan-week-table')?.dataset.sessionCheck"), 'preserved')
  emit('valid background session refresh preserves the mounted planning schedule')

  // A bad cookie while the planner is mounted must clear its visible content
  // when the real session endpoint is revalidated.
  await setSession(`${sessionCookie.value}tampered`)
  await evaluate("window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })); true")
  await wait("location.pathname === '/es/login' && document.querySelector('form')")
  await assertPrivateHidden()
  await browser(['screenshot', artifact.replace(/\.json$/, '-invalid-session.png')])
  emit('mounted Spanish planner disappears and redirects to Spanish login when its live session becomes invalid')

  await setSession(sessionCookie.value)
  await browser(['open', `${base}/weekly-menu-planner`])
  await wait("document.querySelector('.planner-shell')")
  // Leave two private history entries so Back must pass the guard again.
  await clientNavigate('/onboarding?step=recipes')
  await wait("document.querySelector('.onboarding-main')")
  await clientNavigate('/weekly-menu-planner')
  await wait("document.querySelector('.planner-shell')")
  await evaluate("document.querySelector('.header-auth [aria-haspopup=menu]').click(); true")
  await browser(['find', 'role', 'menuitem', 'click', '--name', 'Log out', '--exact'])
  await wait("location.pathname === '/' && document.querySelector('.header-auth')?.innerText.includes('Log in')")
  await observePrivate()
  await browser(['back'])
  await wait("location.pathname === '/login' && document.querySelector('form')")
  await assertPrivateHidden()
  assert.equal(await evaluate('window.privateRendered'), false)
  await browser(['screenshot', artifact.replace(/\.json$/, '-logout-back.png')])
  const revoked = await fetch(`${base}/weekly-menu-planner`, {
    redirect: 'manual', headers: { cookie: `${sessionCookie.name}=${sessionCookie.value}` },
  })
  assert.equal(revoked.status, 307)
  assert.equal(new URL(revoked.headers.get('location'), base).pathname, '/login')
  emit('logout revokes the real server session; browser Back and replaying its old signed cookie cannot reveal private content')
}
