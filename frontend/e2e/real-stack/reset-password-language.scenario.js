// Acceptance criteria: ../RESET-PASSWORD-LANGUAGE.md
import { startMailbox } from './household-client.js'

export default async function scenario({ assert, browser, click, evaluate, wait, emit, artifact }) {
  const base = new URL(process.env.BETTER_AUTH_URL).origin
  const email = 'real-stack@example.invalid'
  const password = 'local-synthetic-password'
  const hydrated = () =>
    wait(`Object.keys(document.querySelector('form') ?? {}).some(key => key.startsWith('__react'))`)
  const link = (locale) => `document.querySelector('.language-link[hreflang="${locale}"]')`
  const switchTo = async (locale, pathname) => {
    await evaluate(`${link(locale)}.click(); true`)
    await wait(`location.pathname === '${pathname}' && ${link(locale === 'es' ? 'en' : 'es')} !== null`)
  }
  const search = () => evaluate('location.search')
  const mailbox = await startMailbox()

  try {
    await browser(['open', `${base}/signup`])
    await hydrated()
    assert.equal(await evaluate(`${link('es')}.getAttribute('href')`), '/es/signup')
    emit('a page without params gets a plain language link')

    assert.equal(
      await evaluate(`fetch('/api/auth/request-password-reset', {
        method:'POST', headers:{'content-type':'application/json'},
        body:JSON.stringify({ email:'${email}', redirectTo:'/reset-password' })
      }).then(r => r.status)`),
      200,
    )
    assert.equal(mailbox.mail.length, 1)
    const [resetUrl] = mailbox.mail[0].text.match(/http\S+reset-password\/\S+/)
    await browser(['open', resetUrl])
    await hydrated()
    const token = await search()
    assert.match(token, /^\?token=.+/)

    await switchTo('es', '/es/reset-password')
    assert.equal(await search(), token)
    await switchTo('en', '/reset-password')
    assert.equal(await search(), token)
    await switchTo('es', '/es/reset-password')
    assert.equal(await search(), token)
    emit('the token survives switching language both ways')

    await browser(['find', 'label', 'Nueva contraseña', 'fill', password, '--exact'])
    await click('Restablecer contraseña')
    await wait(`document.querySelector('h1')?.textContent === 'Contraseña actualizada'`)
    await browser(['screenshot', artifact.replace(/\.json$/, '.png'), '--full'])
    assert.equal(
      await evaluate(`fetch('/api/auth/sign-in/email', {
        method:'POST', headers:{'content-type':'application/json'},
        body:JSON.stringify({ email:'${email}', password:'${password}' })
      }).then(r => r.status)`),
      200,
    )
    emit('the password is reset after switching language and signs in')

    await browser(['open', `${base}/login?error=access_denied`])
    await hydrated()
    await switchTo('es', '/es/login')
    assert.equal(await search(), '?error=access_denied')
    emit('other pages keep their params too')
  } finally {
    mailbox.close()
  }
}
