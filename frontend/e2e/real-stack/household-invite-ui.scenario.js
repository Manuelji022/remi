import { mkdir } from 'node:fs/promises'
import { householdClient, startMailbox } from './household-client.js'

export default async function scenario(helpers) {
  const { assert, browser, evaluate, wait, click, sql, userId, householdsForUser, emit, artifact } = helpers
  const mailbox = await startMailbox()
  try {
    await run()
  } finally {
    mailbox.close()
  }

  async function run() {
    const { mail } = mailbox
    const { origin, ok, selectUser } = await householdClient(helpers)
    const shots = new URL('household-invite/', `file://${artifact}`).pathname
    await mkdir(shots, { recursive: true })
    const sizes = { desktop: ['1440', '900'], phone: ['375', '812'] }
    const viewport = (size) => browser(['set', 'viewport', ...size])
    const visit = (path) => browser(['open', origin + path])
    const heading = (name) =>
      wait(`document.querySelector('main h1')?.textContent === ${JSON.stringify(name)}`)
    const fill = (value) => browser(['find', 'label', 'Email address', 'fill', value])
    const see = (text) => wait(`document.querySelector('main').textContent.includes(${JSON.stringify(text)})`)
    const toast = (text) => wait(`document.querySelector('.toast-region').textContent.includes(${JSON.stringify(text)})`)
    const alert = () => evaluate("document.querySelector('main [role=alert]')?.textContent")
    const pending = () =>
      evaluate("[...document.querySelectorAll('[aria-labelledby=household-pending] li')].map((li) => li.textContent)")
    const invitations = () => sql`select id, email, status from invitation order by created_at`
    const guest = 'invited.person.with.a.rather.long.address@example.invalid'

    await selectUser(userId)
    await viewport(sizes.desktop)
    await visit('/household')
    await heading('Create your household')
    assert.equal(await evaluate("!!document.querySelector('#household-invite')"), false)
    emit('a personal household has no invite section')

    await ok('createHousehold', { name: 'Casa Martínez' })
    await visit('/household')
    await heading('Casa Martínez')
    await fill('not-an-address')
    await click('Send invitation')
    await see('Enter a valid email address.')
    assert.equal(await evaluate("document.querySelector('[name=inviteEmail]').getAttribute('aria-invalid')"), 'true')
    assert.equal(mail.length, 0)
    emit('an invalid address is refused on the page')

    await fill(` ${guest.toUpperCase()} `)
    await click('Send invitation')
    await toast('Invitation sent.')
    await see('Expires in 7 days · Invited by Synthetic E2E')
    const [sent] = await invitations()
    assert.equal(sent.email, guest)
    assert.equal(mail.length, 1)
    assert.equal(mail[0].to, guest)
    assert(mail[0].text.includes(`${origin}/household/invitation/${sent.id}\n`))
    assert.equal((await pending()).length, 1)
    assert.equal(await evaluate("document.querySelector('[name=inviteEmail]').value"), '')
    emit('inviting from the page emails the link, clears the field and lists the invitation', sent)

    await fill('real-stack@example.invalid')
    await click('Send invitation')
    await see('That person is already a member of this household.')
    assert.equal(await alert(), 'That person is already a member of this household.')
    assert.equal(await evaluate("document.querySelector('[name=inviteEmail]').value"), 'real-stack@example.invalid')
    await sql`update "user" set email_verified = false where id = ${userId}`
    await fill('someone@example.invalid')
    await click('Send invitation')
    await see('To invite people, sign in with email and password, or with a Gmail or Google Workspace account.')
    await sql`update "user" set email_verified = true where id = ${userId}`
    mailbox.status = 500
    await click('Send invitation')
    await see("We couldn't send the email. Please try again.")
    mailbox.status = 200
    assert.equal(mail.length, 1)
    assert.equal((await pending()).length, 1)
    emit('refused invitations show their copy and keep the typed address')

    const [household] = await householdsForUser(userId)
    for (const locale of ['en', 'es'])
      for (const [device, size] of Object.entries(sizes)) {
        await viewport(size)
        await visit(`${locale === 'es' ? '/es' : ''}/household`)
        await see(guest)
        await evaluate('document.fonts.ready.then(() => true)')
        assert(!(await evaluate('document.documentElement.scrollWidth > innerWidth')))
        await browser(['screenshot', '--full', `${shots}household-${locale}-${device}.png`])
      }
    await viewport(sizes.desktop)
    await visit('/es/household')
    await see(guest)
    await browser(['find', 'label', 'Correo electrónico', 'fill', 'real-stack@example.invalid'])
    await click('Enviar invitación')
    await see('Esa persona ya es miembro de este hogar.')
    await browser(['screenshot', '--full', `${shots}error-es-desktop.png`])
    emit('the section fits desktop and phone in both languages')

    await visit('/household')
    await see(guest)
    await click(`Cancel invitation to ${guest}`)
    await toast('Invitation cancelled.')
    await wait("!document.querySelector('[aria-labelledby=household-pending]')")
    assert.equal(await evaluate('document.activeElement?.name'), 'inviteEmail')
    assert.equal((await invitations())[0].status, 'canceled')
    await browser(['reload'])
    await heading('Casa Martínez')
    await browser(['wait', '1000'])
    assert.deepEqual(await pending(), [])
    emit('cancel removes the invitation and keeps the focus in the section')

    for (let i = 0; i < 9; i++)
      await sql`insert into invitation (id, organization_id, email, role, status, inviter_id, created_at, expires_at)
        values (${`spent-${i}`}, ${household.id}, ${`spent-${i}@example.invalid`}, 'member', 'canceled', ${userId}, now(), now())`
    await fill(guest)
    await click('Send invitation')
    await see('Your household has reached its limit of 10 invitations in 24 hours. Try again later.')
    emit('the daily limit has its own copy')
  }
}
