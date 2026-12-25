import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'

// Real server/session/DB; network aborts and temporary session-table outages
// exercise errors without fabricating a successful authentication response.
export default async function scenario({
  assert, browser, evaluate, wait: waitFor, click, open, emit, artifact,
  withSessionTableHidden, withSessionExpiry, withSessionUserChanged,
}) {
  const wait = condition => waitFor(`Boolean(${condition})`)
  const sourceFiles = [
    'src/features/auth/components/AuthenticatedSession.tsx',
    'src/features/auth/require-authenticated-user.ts',
    'src/routes/{-$locale}.weekly-menu-planner.tsx',
    'src/routes/{-$locale}.onboarding.tsx',
    'e2e/real-stack/helper.ts',
    'e2e/real-stack/selected.scenario.js',
  ]
  emit('source fingerprints for this run', {
    startedAt: new Date().toISOString(),
    sha256: Object.fromEntries(await Promise.all(sourceFiles.map(async path => [
      path, createHash('sha256').update(await readFile(path)).digest('hex'),
    ]))),
  })
  await browser(['network', 'route', '**/__tsd/console-pipe/sse', '--abort'])
  await open('ok', 'Plan week')
  const base = await evaluate('location.origin')
  const { cookies } = await browser(['cookies'])
  const sessionCookie = cookies.find(cookie => cookie.name.endsWith('session_token'))
  assert(sessionCookie)
  const sessionPattern = '**/api/auth/get-session*'
  const refresh = () => evaluate("window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })); true")
  // The loading placeholders share these classes but hold an inert frame.
  const privateContent = '.planner-shell:not(:has(> [inert])), .onboarding-main:not([inert] ~ .onboarding-main)'
  const hidden = async () => assert.equal(await evaluate(`!!document.querySelector('${privateContent}')`), false)
  const settleRender = () => evaluate('new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve(true))))')
  const observeSession = () => evaluate(`(async () => {
    const {authClient} = await import('/src/features/auth/auth-client.ts');
    window.resilienceUnsubscribe?.();
    window.resilienceUnsubscribe = authClient.$store.atoms.session.subscribe(state => {
      window.resilienceSession = {
        revision: (window.resilienceSession?.revision ?? 0) + 1,
        pending: state.isPending, refreshing: state.isRefetching,
        hasError: Boolean(state.error), status: state.error?.status ?? null,
        userId: state.data?.user.id ?? null,
        expiresAt: state.data?.session.expiresAt?.toISOString() ?? null,
      };
    });
    return true;
  })()`)
  const assertDraft = async () => {
    await settleRender()
    assert.equal(await evaluate("document.querySelector('.plan-week-table')?.dataset.resilienceDraft"), 'retained')
    assert.equal(await evaluate('location.pathname'), '/es/weekly-menu-planner')
  }
  const openDraft = async () => {
    await browser(['open', `${base}/es/weekly-menu-planner`])
    await wait("document.querySelector('.planner-generate:not(:disabled)')")
    await observeSession()
    await click('Planificar semana')
    await wait("document.querySelector('.plan-week-table')")
    await evaluate("document.querySelector('.plan-week-table').dataset.resilienceDraft = 'retained'; true")
  }

  const headers = []
  for (const prefix of ['', '/es']) for (const page of ['/weekly-menu-planner', '/onboarding']) {
    const response = await fetch(`${base}${prefix}${page}`, {
      headers: { cookie: `${sessionCookie.name}=${sessionCookie.value}` },
    })
    assert.equal(response.status, 200)
    const cacheControl = response.headers.get('cache-control')
    assert.match(cacheControl, /private/)
    assert.match(cacheControl, /no-store/)
    await response.text()
    headers.push({path: `${prefix}${page}`, status: response.status, cacheControl})
  }
  emit('private EN/ES HTML responses disable shared and disk caching', headers)

  // A server-verified route identity alone must not grant initial access when
  // the fresh live check fails, even though a prior document was authenticated.
  await browser(['network', 'route', sessionPattern, '--abort'])
  try {
    await browser(['open', `${base}/es/weekly-menu-planner`])
    await wait("document.querySelector('[role=alert]')?.innerText.includes('Algo salió mal')")
    await hidden()
    assert.equal(await evaluate('location.pathname'), '/es/weekly-menu-planner')
    emit('initial failed live check offers retry without rendering private content', {privateRendered: false, destination: '/es/weekly-menu-planner'})
  } finally {
    await browser(['network', 'unroute', sessionPattern])
  }
  await click('Intentar de nuevo')
  await wait("document.querySelector('.planner-generate:not(:disabled)')")
  await observeSession()
  emit('retry recovers the initial failed check using the real server', await evaluate('window.resilienceSession'))

  // An actual app navigation retains the client's cached identity, but the new
  // private boundary still needs a successful initial check of its own.
  await browser(['network', 'route', sessionPattern, '--abort'])
  try {
    await evaluate("document.querySelector('.planner-tools button').click(); true")
    await wait("location.pathname === '/es/onboarding' && document.querySelector('[role=alert]')")
    await hidden()
    await evaluate(`(() => {
      window.resiliencePrivateRendered = false;
      window.resiliencePrivateObserver = new MutationObserver(() => {
        if (document.querySelector('${privateContent}')) window.resiliencePrivateRendered = true;
      });
      window.resiliencePrivateObserver.observe(document.body, {childList:true, subtree:true});
      return true;
    })()`)
    const revision = await evaluate('window.resilienceSession.revision')
    await click('Intentar de nuevo')
    await wait(`window.resilienceSession.revision > ${revision} && window.resilienceSession.hasError && !window.resilienceSession.refreshing`)
    await settleRender()
    await hidden()
    assert.equal(await evaluate('window.resiliencePrivateRendered'), false)
    await evaluate('window.resiliencePrivateObserver.disconnect(); true')
    emit('cached identity and a failed retry do not grant initial private access after app navigation', {privateRendered:false, session:await evaluate('window.resilienceSession')})
  } finally {
    await browser(['network', 'unroute', sessionPattern])
  }
  const traffic = await browser(['network', 'requests', '--filter', '_serverFn'])
  const privateRpc = traffic.requests.filter(request => request.status === 200 &&
    Object.entries(request.responseHeaders ?? {}).some(([key, value]) => key.toLowerCase() === 'cache-control' && value.includes('private') && value.includes('no-store')))
  assert(privateRpc.length > 0)
  emit('client guard RPC disables caching of its serialized identity', privateRpc.map(request => ({url: request.url, status: request.status, cacheControl: Object.entries(request.responseHeaders).find(([key]) => key.toLowerCase() === 'cache-control')[1]})))
  await click('Intentar de nuevo')
  await wait("document.querySelector('.onboarding-main')")
  await evaluate("document.querySelector('.onboarding-later').click(); true")
  await wait("document.querySelector('.planner-generate:not(:disabled)')")
  await click('Planificar semana')
  await wait("document.querySelector('.plan-week-table')")
  await evaluate("document.querySelector('.plan-week-table').dataset.resilienceDraft = 'retained'; true")

  await withSessionTableHidden(async () => {
    await refresh()
    await wait('window.resilienceSession?.status === 500 && !window.resilienceSession.refreshing')
    await assertDraft()
    await browser(['screenshot', artifact.replace(/\.json$/, '-transient-500.png')])
    emit('real get-session 500 preserves the validated unexpired draft', await evaluate('window.resilienceSession'))
  })
  await refresh()
  await wait('!window.resilienceSession.hasError && !window.resilienceSession.refreshing')
  await assertDraft()
  emit('real server recovers from the database outage without remounting the draft', await evaluate('window.resilienceSession'))

  await browser(['network', 'route', sessionPattern, '--abort'])
  try {
    await refresh()
    await wait('window.resilienceSession.hasError && !window.resilienceSession.refreshing')
    await assertDraft()
    emit('network failure preserves the previously validated unexpired draft', await evaluate('window.resilienceSession'))
  } finally {
    await browser(['network', 'unroute', sessionPattern])
  }
  await refresh()
  await wait('!window.resilienceSession.hasError && !window.resilienceSession.refreshing')
  await assertDraft()
  emit('network recovery retains the same mounted draft', await evaluate('window.resilienceSession'))

  // Even while a 500 retains cached session data, its known expiry must remove
  // the private subtree and reach a usable localized login, without an event.
  await withSessionExpiry(12, async expiresAt => {
    // Avoid the server's sliding renewal once, so the real short deadline is
    // observed by the client and the boundary's own expiry timer is exercised.
    await evaluate("(async()=>{const {authClient}=await import('/src/features/auth/auth-client.ts');await authClient.$store.atoms.session.get().refetch({query:{disableCookieCache:true,disableRefresh:true}});return true;})()")
    await wait(`window.resilienceSession.expiresAt === ${JSON.stringify(expiresAt)} && !window.resilienceSession.refreshing`)
    await withSessionTableHidden(async () => {
      await refresh()
      await wait('window.resilienceSession.status === 500 && !window.resilienceSession.refreshing')
      await wait("location.pathname === '/es/login' && document.querySelector('form')")
      await hidden()
      await browser(['screenshot', artifact.replace(/\.json$/, '-expired-during-outage.png')])
      emit('known expiry during a real 500 redirects to usable login instead of a blank/private page', {expiresAt, observedAt: new Date().toISOString(), destination: '/es/login', privateRendered: false})
    })
  })

  await openDraft()
  await withSessionUserChanged(async () => {
    await refresh()
    await wait("location.pathname === '/es/login' && document.querySelector('form')")
    await hidden()
    emit('a different server-verified identity invalidates the mounted draft', await evaluate('window.resilienceSession'))
  })

  await openDraft()
  const signOut = await evaluate("fetch('/api/auth/sign-out', {method:'POST', headers:{'content-type':'application/json'}, body:'{}'}).then(response => response.status)")
  assert.equal(signOut, 200)
  await refresh()
  await wait("location.pathname === '/es/login' && document.querySelector('form')")
  await hidden()
  const revoked = await fetch(`${base}/es/weekly-menu-planner`, {
    redirect: 'manual', headers: {cookie: `${sessionCookie.name}=${sessionCookie.value}`},
  })
  assert.equal(revoked.status, 307)
  assert.equal(new URL(revoked.headers.get('location'), base).pathname, '/es/login')
  emit('confirmed revocation still clears private content and rejects the old signed cookie', {signOutStatus: signOut, replayStatus: revoked.status, replayDestination: '/es/login', session: await evaluate('window.resilienceSession')})
}
