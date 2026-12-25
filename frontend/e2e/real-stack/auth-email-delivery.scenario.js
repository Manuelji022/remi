// Acceptance criteria: ../AUTH-EMAIL-DELIVERY.md
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { startMailbox } from './household-client.js'

export default async function scenario({ assert, browser, click, evaluate, wait, emit, artifact }) {
  const base = process.env.BETTER_AUTH_URL
  const email = 'email-delivery@example.invalid'
  const fill = (name, value) => browser(['find', 'label', name, 'fill', value, '--exact'])
  const alertText = `document.querySelector('.auth-form-error')?.textContent.trim()`
  const mailbox = await startMailbox()

  try {
    await browser(['network', 'route', '**/__tsd/console-pipe/sse', '--abort'])
    mailbox.status = 500
    await browser(['open', `${base}/es/signup`])
    await wait("Object.keys(document.querySelector('form') ?? {}).some(key => key.startsWith('__react'))")
    await fill('Nombre', 'Synthetic Delivery')
    await fill('Email', email)
    await fill('Contraseña', 'local-synthetic-password')
    await click('Crear cuenta')
    await wait(`location.pathname === '/es/two-factor'`)
    await wait(`${alertText} === 'No se pudo enviar el código de verificación.'`)
    await browser(['screenshot', artifact.replace(/\.json$/, '.png'), '--full'])
    emit('a rejected login code email is shown on the code page')

    mailbox.status = 200
    await click('Reenviar código')
    await wait(`${alertText} === '' && !document.querySelector('.auth-resend button').disabled`)
    assert.equal(mailbox.mail.length, 1)
    const [code] = mailbox.mail[0].text.match(/\b\d{6}\b/)
    await fill('Código de verificación', code)
    await click('Verificar código')
    await wait(`location.pathname === '/es/onboarding'`)
    emit('resending clears the error and the delivered code signs in')

    mailbox.status = 500
    const request = (address) =>
      evaluate(`fetch('/api/auth/request-password-reset', {
        method:'POST', headers:{'content-type':'application/json'},
        body:JSON.stringify({ email:${JSON.stringify(address)}, redirectTo:'/reset-password' })
      }).then(async r => ({ status: r.status, body: await r.json() }))`)
    const known = await request(email)
    assert.equal(known.status, 200)
    assert.deepEqual(await request('nobody@example.invalid'), known)
    emit('a rejected reset email answers like an unknown address')

    const log = await readFile(join(process.cwd(), '..', 'server.log'), 'utf8')
    assert.match(log, /Reset password email failed: Down/)
    assert.match(log, /Login code email failed: Down/)
    emit('both rejected emails are in the server log')
  } finally {
    mailbox.close()
  }
}
