import { mkdir } from 'node:fs/promises'
import { householdClient } from './household-client.js'

export default async function scenario(helpers) {
  const { assert, browser, evaluate, wait, click, sql, userId, householdsForUser, emit, artifact } = helpers
  const { origin, invoke, read, ok, selectUser } = await householdClient(helpers)
  const shots = new URL('household-leave/', `file://${artifact}`).pathname
  await mkdir(shots, { recursive: true })
  const sizes = { desktop: ['1440', '900'], phone: ['375', '812'] }
  const viewport = (size) => browser(['set', 'viewport', ...size])
  const visit = (path) => browser(['open', origin + path])
  const json = JSON.stringify
  const heading = (name) => wait(`document.querySelector('main h1')?.textContent === ${json(name)}`)
  const toast = (text) => wait(`document.querySelector('.toast-region').textContent.includes(${json(text)})`)
  const buttons = () =>
    evaluate("[...document.querySelectorAll('[aria-labelledby=household-members] button')].map((b) => b.getAttribute('aria-label') ?? b.textContent)")
  const dialog = () => evaluate("document.querySelector('dialog[open]')?.textContent ?? null")
  const inDialog = (name) =>
    browser(['find', 'role', 'button', 'click', '--name', name, '--exact'])
  const names = () =>
    evaluate("[...document.querySelectorAll('[aria-labelledby=household-members] .household-member-name')].map((n) => n.textContent)")
  const members = async () =>
    (await sql`select user_id from member where organization_id = ${household.id}`).map((row) => row.user_id).sort()
  const plannerReady = async () => {
    // An empty week draws no day cards, so wait on the frame and its loader.
    await wait("!!document.querySelector('.planner-week-nav') && !document.querySelector('.ghost-week-loading')")
    await browser(['wait', '1500'])
  }
  const shoot = async (name, open) => {
    for (const locale of ['en', 'es'])
      for (const [device, size] of Object.entries(sizes)) {
        await viewport(size)
        await visit(locale === 'es' ? '/es/household' : '/household')
        await heading('Casa A')
        await browser(['wait', '500'])
        if (open) {
          await open[locale]()
          await browser(['wait', '800'])
        }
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

  await viewport(sizes.desktop)
  await selectUser(userId)
  await ok('createHousehold', { name: 'Casa A' })
  const [household] = await householdsForUser(userId)
  const recipe = await read(invoke('recipes', 'createRecipe', { name: 'Paella of A', slots: ['lunch'], ingredients: [] }))
  const { menu } = await read(invoke('weekly-menu', 'loadWeeklyMenu', { weekStart: monday }))
  menu.days.Sunday.lunchRecipeId = recipe.id
  await read(invoke('weekly-menu', 'saveWeeklyMenu', menu))
  await visit('/household')
  await heading('Casa A')
  assert.deepEqual(await buttons(), [])
  emit('a solo owner has no leave or remove action')

  const b = 'leave-b'
  const c = 'leave-c'
  for (const [id, name] of [[b, 'Member B'], [c, 'Member C']]) {
    await sql`insert into "user" (id, name, email, email_verified) values (${id}, ${name}, ${`${id}@example.invalid`}, true)`
    await sql`insert into member (id, user_id, organization_id, role, created_at) values (${`m-${id}`}, ${id}, ${household.id}, 'member', now())`
  }
  await sql`insert into invitation (id, organization_id, email, role, status, inviter_id, created_at, expires_at)
    values ('by-c', ${household.id}, 'friend@example.invalid', 'member', 'pending', ${c}, now(), now() + interval '7 days')`

  // A refused leave: the page was opened as a member, who has since become the owner.
  await selectUser(b)
  await visit('/household')
  await heading('Casa A')
  assert.deepEqual(await buttons(), ['Leave household'])
  await sql`update member set role = 'owner' where user_id = ${b}`
  await click('Leave household')
  await inDialog('Leave household')
  await wait("document.querySelector('main [role=alert]')?.textContent === \"The owner can't leave while other people are in the household.\"")
  await sql`update member set role = 'member' where user_id = ${b}`
  emit('owner_cannot_leave has its own copy')

  await shoot('member')
  await shoot('leave-dialog', {
    en: () => click('Leave household'),
    es: () => click('Salir del hogar'),
  })

  await visit('/household')
  await heading('Casa A')
  await click('Leave household')
  assert((await dialog()).includes("lose access to this household's recipes and menus, including the ones you added."))
  await click('Cancel')
  await wait("!document.querySelector('dialog[open]')")
  assert.equal((await members()).length, 3)
  await click('Leave household')
  await inDialog('Leave household')
  await toast('You left Casa A.')
  await heading('Create your household')
  assert.equal(await evaluate('location.pathname'), '/household')
  assert.equal(await evaluate('document.activeElement?.id'), 'main')
  assert.deepEqual(await members(), [c, userId].sort())
  // Client-side, so anything kept from the old household would still be there.
  await browser(['find', 'role', 'link', 'click', '--name', 'Weekly menu', '--exact'])
  await wait("location.pathname === '/weekly-menu-planner'")
  await plannerReady()
  assert.equal(await evaluate("!!document.querySelector('.planner-household')"), false)
  assert.equal(await evaluate("document.querySelector('main').textContent.includes('Paella of A')"), false)
  await browser(['screenshot', `${shots}left-planner-en-desktop.png`])
  assert.deepEqual(await read(invoke('recipes', 'listRecipes')), [])
  emit('leaving asks first, then gives an empty personal space: no pill, menu or recipes')

  await selectUser(userId)
  await visit('/household')
  await heading('Casa A')
  assert.deepEqual(await buttons(), ['Remove Member C'])
  await wait("document.querySelector('[aria-labelledby=household-pending]')?.textContent.includes('friend@')")
  await shoot('owner')
  await shoot('remove-dialog', {
    en: () => click('Remove Member C'),
    es: () => click('Quitar a Member C'),
  })

  await visit('/household')
  await heading('Casa A')
  await click('Remove Member C')
  await browser(['press', 'Escape'])
  await wait("!document.querySelector('dialog[open]')")
  assert.equal(await evaluate("document.activeElement?.getAttribute('aria-label')"), 'Remove Member C')
  assert.equal((await members()).length, 2)
  const email = () => evaluate("document.querySelector('[name=inviteEmail]').value")
  await browser(['find', 'label', 'Email address', 'fill', 'half-typed@'])
  await click('Remove Member C')
  assert((await dialog()).includes('Remove Member C?'))
  await inDialog('Remove member')
  await toast('Member C was removed.')
  await wait("document.activeElement?.id === 'household-members'")
  assert.deepEqual(await names(), ['Synthetic E2E'])
  assert.deepEqual(await members(), [userId])
  await wait("!document.querySelector('[aria-labelledby=household-pending]')")
  assert.equal(await email(), 'half-typed@')
  emit('the owner removes a member through the dialog; their pending invitation goes too and the typed address stays')

  // Gone before the owner confirms.
  const join = async (id, name) => {
    await sql`insert into "user" (id, name, email, email_verified) values (${id}, ${name}, ${`${id}@example.invalid`}, true)`
    await sql`insert into member (id, user_id, organization_id, role, created_at) values (${`m-${id}`}, ${id}, ${household.id}, 'member', now())`
  }
  await join('leave-d', 'Member D')
  await visit('/household')
  await heading('Casa A')
  await click('Remove Member D')
  await sql`delete from member where id = 'm-leave-d'`
  await inDialog('Remove member')
  await toast('Member D was removed.')
  assert.deepEqual(await names(), ['Synthetic E2E'])
  assert.equal(await evaluate("!!document.querySelector('main [role=alert]')"), false)
  emit('removing someone who already left succeeds and refreshes')

  // Removed by the owner while their page is open.
  await join('leave-e', 'Member E')
  await selectUser('leave-e')
  await visit('/household')
  await heading('Casa A')
  await click('Leave household')
  await sql`delete from member where id = 'm-leave-e'`
  await inDialog('Leave household')
  await toast('You left Casa A.')
  await heading('Create your household')
  assert.equal(await evaluate('document.activeElement?.id'), 'main')
  emit('leaving after being removed counts as having left')
}
