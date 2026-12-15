import { householdClient, startMailbox } from './household-client.js'

export default async function scenario(helpers) {
  const { assert, browser, evaluate, wait, click, sql, userId, householdsForUser, emit } = helpers
  const mailbox = await startMailbox()
  try {
    await run()
  } finally {
    mailbox.close()
  }

  async function run() {
    const { mail } = mailbox
    const { origin, ok, selectUser } = await householdClient(helpers)
    const json = JSON.stringify
    const on = (path) => wait(`location.pathname === ${json(path)}`)
    const fill = (label, value) => browser(['find', 'label', label, 'fill', value, '--exact'])
    const heading = (name) => wait(`document.querySelector('main h1')?.textContent === ${json(name)}`)
    const stored = () => evaluate("sessionStorage.getItem('remi:pending-invitation')")
    const hydrated = () =>
      wait("Object.keys(document.querySelector('form') ?? {}).some((key) => key.startsWith('__react'))")
    const email = 'newcomer@example.invalid'

    await selectUser(userId)
    await ok('createHousehold', { name: 'Casa A' })
    const invitation = await ok('inviteToHousehold', { email })
    const path = `/household/invitation/${invitation.id}`
    assert(mail.at(-1).text.includes(`${origin}${path}\n`))

    await browser(['cookies', 'clear'])
    await browser(['open', origin + path])
    await on('/login')
    await hydrated()
    await wait("sessionStorage.getItem('remi:pending-invitation') !== null")
    await browser(['find', 'role', 'link', 'click', '--name', 'Sign up', '--exact'])
    await on('/signup')
    // The path changes before the login form is replaced.
    await wait("!!document.querySelector('form [name=name]')")
    await hydrated()
    assert.equal(await stored(), invitation.id)
    emit('an invitee without an account can sign up from the login page, keeping the invitation')

    await fill('Name', 'Newcomer N')
    await fill('Email', email)
    await fill('Password', 'local-synthetic-password')
    const before = mail.length
    await click('Create account')
    await on('/two-factor')
    const code = () => mail.slice(before).map((message) => /\b\d{6}\b/.exec(message.text)?.[0]).find(Boolean)
    const deadline = Date.now() + 10_000
    while (!code() && Date.now() < deadline) await new Promise((resolve) => setTimeout(resolve, 100))
    await fill('Verification code', code())
    await click('Verify code')
    await on(path)
    await heading('Join Casa A')
    assert.equal(await stored(), null)
    // A brand-new account has nothing to move or lose.
    assert.equal(await evaluate("/will be (added|replaced|deleted)/.test(document.querySelector('main').textContent)"), false)
    emit('after the signup code they land on the invitation, before onboarding, with nothing to warn about')

    await click('Accept')
    await on('/weekly-menu-planner')
    // The planner shows nothing about the household; the account menu names it.
    await wait("!!document.querySelector('.header-avatar')")
    await browser(['click', '.header-avatar'])
    await wait("document.querySelector('.menu:popover-open .menu-item-detail')?.textContent === 'Casa A'")
    const [{ id }] = await sql`select id from "user" where email = ${email}`
    assert.equal((await householdsForUser(id))[0].name, 'Casa A')
    emit('accepting puts the new account in the household and lands on the planner')
  }
}
