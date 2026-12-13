export default async function scenario({
  assert,
  browser,
  evaluate,
  wait,
  click,
  open,
  emit,
  artifact,
}) {
  const auth = "document.querySelector('.header-auth')"
  // The name is in the avatar's accessible name; the menu that shows it is closed.
  const signedInAs = `document.querySelector('.header-avatar')?.getAttribute('aria-label')?.includes('Synthetic E2E')`

  await open('ok', 'Plan week')
  const base = await evaluate('location.origin')
  await wait(signedInAs)
  assert.equal(await evaluate(`!document.querySelector('.header-planner')`), true)
  // As the server draws it, before the session check: avatar reserved, no link.
  const plannerServerHeader = await evaluate(
    `fetch('/weekly-menu-planner').then(r => r.text()).then(html => { const page = new DOMParser().parseFromString(html, 'text/html'); return { pending: page.querySelector('.header-auth')?.getAttribute('data-pending') ?? null, link: Boolean(page.querySelector('.header-planner')) } })`,
  )
  assert.deepEqual(plannerServerHeader, { pending: 'avatar', link: false })
  emit('the planner header has no link to itself', plannerServerHeader)

  const sharedHeaderStyles = async () => {
    const styles = []
    for (const width of [390, 1440]) {
      await browser(['set', 'viewport', String(width), '1200'])
      styles.push(await evaluate(`document.fonts.ready.then(() => {
        const header = getComputedStyle(document.querySelector('.site-header'))
        const language = getComputedStyle(document.querySelector('.header-auth a[hreflang]'))
        return { width: innerWidth, background: header.backgroundColor,
          language: [language.fontSize, language.lineHeight, language.borderColor, language.width, language.height] }
      })`))
    }
    return styles
  }
  const plannerStyles = await sharedHeaderStyles()

  await browser(['find', 'role', 'link', 'click', '--name', 'Remi, home', '--exact'])
  await wait(`location.pathname === '/' && !!document.querySelector('.header-planner')`)
  const landingStyles = await sharedHeaderStyles()
  assert.deepEqual(plannerStyles, landingStyles, 'Shared header styles match the landing on mobile and desktop')
  emit('header background and language control styles match across pages', landingStyles)

  await browser(['find', 'role', 'link', 'click', '--name', 'Weekly menu', '--exact'])
  await wait(
    `location.pathname === '/weekly-menu-planner' && ${signedInAs} && !document.querySelector('.header-planner')`,
  )
  emit('signed in, the landing header Weekly menu link opens the planner')

  // The account menu is a popover: Log out is only on screen once it opens.
  await evaluate(`${auth}.querySelector('[aria-haspopup="menu"]').click()`)
  await wait(`document.querySelector('.menu:popover-open')?.innerText.includes('Log out')`)
  const signedIn = await evaluate(
    `${auth}.innerText + '\\n' + document.querySelector('.menu').innerText`,
  )
  assert.match(signedIn, /Synthetic E2E/)
  assert.match(signedIn, /Log out/)
  await browser(['screenshot', artifact.replace(/\.json$/, '-signed-in.png')])
  emit('signed-in header shows the current user and Log out', signedIn)

  await browser(['find', 'role', 'menuitem', 'click', '--name', 'Log out', '--exact'])
  await wait(
    `location.pathname === '/' && ${auth}?.innerText.includes('Log in')`,
  )
  // The landing header asks signed-out visitors only to log in.
  const signedOut = await evaluate(`${auth}.innerText`)
  assert.match(signedOut, /Log in/)
  assert.doesNotMatch(signedOut, /Weekly menu/)
  await browser(['screenshot', artifact.replace(/\.json$/, '-signed-out.png')])
  emit('sign-out navigates home and shows the signed-out header', signedOut)

  await browser([
    'network',
    'route',
    '*',
    '--abort',
    '--resource-type',
    'script',
  ])
  try {
    await browser(['open', `${base}/`])
    await wait(`${auth}?.getAttribute('aria-busy') === 'true'`)
    const loading = await evaluate(
      `(() => { const element = ${auth}; const box = element.getBoundingClientRect(); return { busy: element.getAttribute('aria-busy'), children: element.querySelectorAll(':scope > :not([hreflang])').length, width: box.width, height: box.height } })()`,
    )
    assert.equal(loading.busy, 'true')
    assert.equal(loading.children, 0)
    assert(loading.width > 0)
    assert(loading.height > 0)
    await browser(['screenshot', artifact.replace(/\.json$/, '-loading.png')])
    emit('server-rendered pending header has only the language link and reserves space', loading)
  } finally {
    await browser(['network', 'unroute', '*'])
  }

  await browser(['open', `${base}/es`])
  await wait(
    `${auth}?.getAttribute('aria-busy') === 'false' && ${auth}?.innerText.includes('Entrar')`,
  )
  const logo = await evaluate(
    `(() => { const link = document.querySelector('.header-logo'); return { label: link.getAttribute('aria-label'), text: link.textContent } })()`,
  )
  assert.equal(logo.label, 'Remi, inicio')
  assert.equal(logo.text, 'remi')
  await browser([
    'find',
    'role',
    'link',
    'click',
    '--name',
    logo.label,
    '--exact',
  ])
  assert.equal(await evaluate('location.pathname'), '/es')
  emit('Spanish logo link exposes its localized accessible name', logo)
}
