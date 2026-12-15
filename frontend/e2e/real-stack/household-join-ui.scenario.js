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
    const { origin, invoke, read, ok, selectUser } = await householdClient(helpers)
    const shots = new URL('household-join/', `file://${artifact}`).pathname
    await mkdir(shots, { recursive: true })
    const sizes = { desktop: ['1440', '900'], phone: ['375', '812'] }
    const viewport = (size) => browser(['set', 'viewport', ...size])
    const visit = (path) => browser(['open', origin + path])
    const json = JSON.stringify
    const see = (text) => wait(`document.querySelector('main')?.textContent.includes(${json(text)})`)
    const heading = (name) => wait(`document.querySelector('main h1')?.textContent === ${json(name)}`)
    const on = (path) => wait(`location.pathname === ${json(path)}`)
    const fill = (label, value) => browser(['find', 'label', label, 'fill', value, '--exact'])
    const link = (name) => browser(['find', 'role', 'link', 'click', '--name', name, '--exact'])
    const stored = () => evaluate("sessionStorage.getItem('remi:pending-invitation')")
    const hydrated = () =>
      wait("Object.keys(document.querySelector('form') ?? {}).some((key) => key.startsWith('__react'))")
    const statusOf = async (id) => (await sql`select status from invitation where id = ${id}`)[0].status
    const banner = () => evaluate("document.querySelector('.household-banner')?.textContent ?? null")
    const plannerReady = async () => {
      await wait("!!document.querySelector('.day-card') && !document.querySelector('.ghost-week-loading')")
      await browser(['wait', '1500'])
    }
    const sunday = () => evaluate(`document.querySelector('.day-card[data-day="6"]').textContent`)
    const sundayHas = (text) =>
      wait(`!!document.querySelector('.day-card[data-day="6"]')?.textContent.includes(${JSON.stringify(text)})`)
    // The planner shows nothing about the household; the account menu names it.
    const menuNames = async (name) => {
      await browser(['click', '.header-avatar'])
      await wait(`document.querySelector('.menu:popover-open .menu-item-detail')?.textContent === ${JSON.stringify(name)}`)
      await browser(['press', 'Escape'])
    }
    const shoot = async (name, path, ready) => {
      for (const locale of ['en', 'es'])
        for (const [device, size] of Object.entries(sizes)) {
          await viewport(size)
          await visit(locale === 'es' ? `/es${path}` : path)
          await ready()
          await evaluate('document.fonts.ready.then(() => true)')
          assert(!(await evaluate('document.documentElement.scrollWidth > innerWidth')))
          await browser(['screenshot', `${shots}${name}-${locale}-${device}.png`])
        }
      await viewport(sizes.desktop)
    }

    const today = new Date()
    const monday = new Date(today.getTime() - ((today.getUTCDay() + 6) % 7) * 86_400_000)
      .toISOString()
      .slice(0, 10)
    const createRecipe = (name, slots = ['lunch']) =>
      read(invoke('recipes', 'createRecipe', { name, slots, ingredients: [] }))
    const nextMonday = new Date(Date.parse(monday) + 7 * 86_400_000).toISOString().slice(0, 10)
    const planSunday = async (recipe, weekStart = monday) => {
      const { menu } = await read(invoke('weekly-menu', 'loadWeeklyMenu', { weekStart }))
      menu.days.Sunday.lunchRecipeId = recipe.id
      await read(invoke('weekly-menu', 'saveWeeklyMenu', menu))
    }
    const nextWeekOf = (household) => sql`select d.day, d.lunch_recipe_id, d.dinner_recipe_id
      from weekly_menu m join weekly_menu_day d on d.weekly_menu_id = m.id
      where m.organization_id = ${household} and m.week_start = ${nextMonday} order by d.day`
    const invitationLink = () => new URL(/http\S+\/household\/invitation\/\S+/.exec(mail.at(-1).text)[0]).pathname

    // A: a household with a menu. B: a password account with its own data.
    await selectUser(userId)
    await ok('createHousehold', { name: 'Casa A' })
    const paella = await createRecipe('Paella of A')
    await planSunday(paella)
    await planSunday(paella, nextMonday)
    const email = 'joiner@example.invalid'
    const password = 'local-synthetic-password'
    assert.equal(await evaluate(`fetch('/api/auth/sign-up/email', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: ${json(json({ name: 'Joiner B', email, password }))},
    }).then((response) => response.ok)`), true)
    const [{ id: b }] = await sql`select id from "user" where email = ${email}`
    await sql`update "user" set email_verified = true where id = ${b}`
    await selectUser(b)
    await planSunday(await createRecipe('Tortilla of B', ['lunch', 'dinner']))
    await selectUser(userId)
    const first = await ok('inviteToHousehold', { email })
    const path = invitationLink()
    assert.equal(path, `/household/invitation/${first.id}`)

    // Signed out: the link leads through sign-in and comes back.
    await viewport(sizes.desktop)
    await browser(['cookies', 'clear'])
    await visit(path)
    await on('/login')
    await hydrated()
    assert.equal(await evaluate("new URLSearchParams(location.search).get('invitation')"), first.id)
    await wait("sessionStorage.getItem('remi:pending-invitation') !== null")
    assert.equal(await stored(), first.id)
    // Starting OAuth stores where it will come back to; Google is unreachable.
    await click('Continue with Google')
    let state
    for (let attempt = 0; attempt < 100 && !state; attempt++) {
      await new Promise((resolve) => setTimeout(resolve, 100))
      ;[state] = await sql`select value from verification where value like '%callbackURL%'`
    }
    assert.equal(JSON.parse(state.value).callbackURL, path)
    // The blocked navigation to Google must finish before the next one.
    await browser(['wait', '1500'])
    await visit(`/login?invitation=${first.id}`)
    await hydrated()
    await fill('Email', email)
    await fill('Password', password)
    await click('Log in')
    await on('/two-factor')
    await wait("!!document.querySelector('[name=code]')")
    const deadline = Date.now() + 10_000
    while (!/\b\d{6}\b/.test(mail.at(-1).text) && Date.now() < deadline)
      await new Promise((resolve) => setTimeout(resolve, 100))
    await fill('Verification code', /\b\d{6}\b/.exec(mail.at(-1).text)[0])
    await click('Verify code')
    await on(path)
    await heading('Join Casa A')
    assert.equal(await stored(), null)
    emit('a signed-out invitee signs in with password and code and lands on the invitation; Google would return there too')

    await see('Your recipe will be added to Casa A.')
    await see("Your weekly menu will be replaced by the household's.")
    await see("This can't be undone.")
    await see('Synthetic E2E invited you')
    await shoot('invitation', path, () => wait("document.querySelector('main h1')?.textContent.includes('Casa A')"))
    emit('the invitation warns about the one recipe and one menu')

    await visit('/weekly-menu-planner')
    await plannerReady()
    await wait("!!document.querySelector('.household-banner')")
    assert((await banner()).includes('Synthetic E2E invited you to Casa A'))
    assert((await sunday()).includes('Tortilla of B'))
    assert.equal(await evaluate("!!document.querySelector('.planner-household')"), false)
    await shoot('banner', '/weekly-menu-planner', async () => {
      await plannerReady()
      await wait("!!document.querySelector('.household-banner')")
    })
    // A tab left on the planner with an unsaved week, while another accepts.
    const [casaA] = await householdsForUser(userId)
    const theirs = await nextWeekOf(casaA.id)
    const generatePreview = async () => {
      await visit('/weekly-menu-planner')
      // An empty week draws no day cards, so wait on the button.
      await wait("[...document.querySelectorAll('button')].some((b) => b.textContent.trim() === 'Plan week' && !b.disabled)")
      await browser(['wait', '1000'])
      await click('Plan week')
      await wait("!!document.querySelector('dialog.plan-week[open]')")
      await click('Generate menu')
      await wait("[...document.querySelectorAll('.planner-ai-preview button')].some((b) => b.textContent.trim() === 'Save menu' && !b.disabled)")
    }
    const { tabs } = await browser(['tab', 'list'])
    const firstTab = tabs.find((tab) => tab.active).tabId
    const elsewhere = async (action) => {
      await browser(['tab', 'new', '--label', 'other', origin + '/api/auth/get-session'])
      await action()
      // Back to the first tab. Closing this one trips agent-browser's domain
      // guard, so it stays open.
      await browser(['tab', firstTab])
    }
    await generatePreview()
    await elsewhere(async () => {
      await visit('/weekly-menu-planner')
      await plannerReady()
      await wait("!!document.querySelector('.household-banner')")
      await link('View')
      await heading('Join Casa A')
      await click('Accept')
    // Client-side navigation: nothing is reloaded by hand.
    await on('/weekly-menu-planner')
    await plannerReady()
    await sundayHas('Paella of A')
    await menuNames('Casa A')
    const planned = await sunday()
    assert(planned.includes('Paella of A') && !planned.includes('Tortilla of B'), planned)
    assert.equal(await banner(), null)
    const recipes = (await read(invoke('recipes', 'listRecipes'))).map((recipe) => recipe.name)
    assert(recipes.includes('Tortilla of B') && recipes.includes('Paella of A'), recipes.join())
    assert.equal(await statusOf(first.id), 'accepted')
    await browser(['screenshot', `${shots}accepted-en-desktop.png`])
    emit("accepting lands on the planner with the household's menu, named in the account menu; B's recipe moved", recipes)
    })

    // Headless tabs send no focus event of their own.
    await evaluate("window.dispatchEvent(new Event('focus'))")
    await sundayHas('Paella of A')
    await plannerReady()
    assert.equal(await evaluate("!!document.querySelector('.planner-ai-preview')"), false)
    assert((await sunday()).includes('Paella of A'))
    assert.deepEqual(await nextWeekOf(casaA.id), theirs)
    emit("after focus, a tab opened before accepting drops its preview and shows the household's menu")

    // A second invitation, from another household, while B shares one.
    await sql`insert into "user" (id, name, email, email_verified) values ('join-e', 'Elena E', 'elena@example.invalid', true)`
    await selectUser('join-e')
    await ok('createHousehold', { name: 'Casa E' })
    const second = await ok('inviteToHousehold', { email })
    await selectUser(b)
    await visit('/weekly-menu-planner')
    await plannerReady()
    await wait("!!document.querySelector('.household-banner')")
    await link('View')
    await heading('Join Casa E')
    await see("You're already in Casa A with other people.")
    assert.equal(await evaluate("[...document.querySelectorAll('main button')].some((button) => button.textContent === 'Accept')"), false)
    await click('Decline')
    await on('/weekly-menu-planner')
    await plannerReady()
    await browser(['wait', '1000'])
    assert.equal(await banner(), null)
    assert.equal(await statusOf(second.id), 'rejected')
    emit('someone sharing a household is told to leave first, and can decline; the notice is gone')

    // Another account, and an account that named a household of its own.
    await sql`insert into "user" (id, name, email, email_verified) values ('join-c', 'Carla C', 'carla@example.invalid', true)`
    await selectUser('join-c')
    await visit(path)
    await heading("This invitation isn't available")
    await shoot('unavailable', path, () => wait("!!document.querySelector('main h1') && !document.querySelector('main[aria-busy]')"))
    await visit(path)
    await heading("This invitation isn't available")
    await click('Go to your week')
    await on('/onboarding')
    emit('another account gets the not-available page, whose button continues the usual sign-in path')

    await ok('createHousehold', { name: 'Casa C' })
    await selectUser(userId)
    await ok('inviteToHousehold', { email: 'carla@example.invalid' })
    await selectUser('join-c')
    await visit(invitationLink())
    await see('Your household Casa C will be deleted.')
    // Someone joins Casa C while the page is open: the answer is to leave first.
    const [casaC] = await householdsForUser('join-c')
    await sql`insert into "user" (id, name, email, email_verified) values ('join-f', 'Fede F', 'fede@example.invalid', true)`
    await sql`insert into member (id, user_id, organization_id, role, created_at) values ('m-join-f', 'join-f', ${casaC.id}, 'member', now())`
    await click('Accept')
    await see('You own Casa C and other people are in it.')
    assert.equal(await evaluate("!!document.querySelector('main [role=alert]')"), false)
    await sql`delete from member where id = 'm-join-f'`
    await visit(invitationLink())
    await see('Your household Casa C will be deleted.')
    emit('already_in_household shows the leave-first card without a generic error')
    await click('Decline')
    await on('/onboarding')
    assert.equal((await householdsForUser('join-c'))[0].name, 'Casa C')
    emit('a named household is announced as deleted; declining keeps it and continues the usual sign-in path')

    // Accepted elsewhere and no focus event: saving is what has to notice.
    await sql`insert into "user" (id, name, email, email_verified) values ('join-g', 'Gala G', 'gala@example.invalid', true)`
    await selectUser(userId)
    const third = await ok('inviteToHousehold', { email: 'gala@example.invalid' })
    await selectUser('join-g')
    await createRecipe('Gazpacho of G', ['lunch', 'dinner'])
    await generatePreview()
    await ok('acceptHouseholdInvitation', { id: third.id })
    await click('Save menu')
    await wait("!document.querySelector('.planner-ai-preview')")
    await sundayHas('Paella of A')
    await browser(['wait', '1500'])
    assert.equal(await evaluate("!!document.querySelector('.planner-ai-preview')"), false)
    assert.deepEqual(await nextWeekOf(casaA.id), theirs)
    emit("saving an out-of-date preview writes nothing and reloads the household's data")

    await browser(['cookies', 'clear'])
    await visit(path)
    await on('/login')
    await wait("sessionStorage.getItem('remi:pending-invitation') !== null")
    await selectUser(userId)
    await visit('/household')
    await heading('Casa A')
    await click('Account, Synthetic E2E')
    await browser(['find', 'role', 'menuitem', 'click', '--name', 'Log out', '--exact'])
    await on('/')
    assert.equal(await stored(), null)
    emit('signing out forgets the stored invitation')

  }
}
