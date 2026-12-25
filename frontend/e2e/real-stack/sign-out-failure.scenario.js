// Acceptance criteria: ../SIGN-OUT-FAILURE.md
export default async function scenario({ assert, browser, evaluate, wait, userId, useSession, emit, artifact }) {
  const base = new URL(process.env.BETTER_AUTH_URL).origin
  const signOutUrl = '**/api/auth/sign-out'
  const toasts = `document.querySelector('.toast-region').textContent`
  const toast = (text) => wait(`${toasts}.includes(${JSON.stringify(text)})`)
  const signedIn = () => evaluate(`fetch('/api/auth/get-session').then(r => r.json()).then(s => s?.user?.id ?? null)`)
  const logOut = async (label) => {
    await wait(`document.querySelector('.header-avatar') !== null && ${toasts} === ''`)
    await evaluate(`document.querySelector('.header-avatar').click(); true`)
    const item = `[...document.querySelectorAll('[role="menuitem"]')].find(i => i.textContent.trim() === ${JSON.stringify(label)})`
    await wait(`${item} !== undefined`)
    await evaluate(`${item}.click(); true`)
  }

  await browser(['open', `${base}/api/auth/get-session`])
  await useSession(userId)
  await browser(['set', 'viewport', '1440', '900'])

  await browser(['open', `${base}/household`])
  await browser(['network', 'route', signOutUrl, '--abort'])
  await logOut('Log out')
  await toast("Couldn't log out.")
  await browser(['screenshot', artifact.replace(/\.json$/, '.png')])
  assert.equal(await evaluate('location.pathname'), '/household')
  assert.equal(await signedIn(), userId)
  emit('an unreachable server is reported and the session stays')

  await browser(['open', `${base}/es/household`])
  await logOut('Cerrar sesión')
  await toast('No se pudo cerrar sesión.')
  emit('the message follows the page language')
  await browser(['network', 'unroute', signOutUrl])

  // A real server error: use up the production rate limit for sign-out.
  await browser(['open', `${base}/household`])
  await wait(`document.querySelector('.header-avatar') !== null`)
  const status = await evaluate(`(async () => {
    let status
    for (let attempt = 0; attempt <= 100 && status !== 429; attempt++)
      status = (await fetch('/api/auth/sign-out', { method: 'POST', credentials: 'omit', headers: { 'content-type': 'application/json' }, body: '{}' })).status
    return status
  })()`)
  assert.equal(status, 429)
  await logOut('Log out')
  await toast("Couldn't log out.")
  assert.equal(await signedIn(), userId)
  emit('a refusal from the server is reported and the session stays')

  // The limit's window is ten seconds.
  await evaluate('new Promise(resolve => setTimeout(resolve, 11000))')
  await logOut('Log out')
  await wait(`location.pathname === '/'`)
  assert.equal(await signedIn(), null)
  assert.equal(await evaluate(`${toasts}.includes("Couldn't log out.")`), false)
  emit('a working sign-out still leaves the page and ends the session')
}
