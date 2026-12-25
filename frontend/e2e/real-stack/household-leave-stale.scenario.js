// Acceptance criteria: ../HOUSEHOLD-LEAVE-STALE.md
export default async function scenario({ assert, browser, click, evaluate, wait, sql, userId, useSession, householdsForUser, emit, artifact }) {
  const base = new URL(process.env.BETTER_AUTH_URL).origin
  const heading = (name) => wait(`document.querySelector('main h1')?.textContent === '${name}'`)
  const toast = (text) => wait(`document.querySelector('.toast-region').textContent.includes('${text}')`)
  const names = async () => (await householdsForUser(userId)).map((row) => row.name)
  const moveTo = async (id) => {
    await sql`delete from member where user_id = ${userId}`
    await sql`insert into member (id, user_id, organization_id, role, created_at) values (${`m-${id}`}, ${userId}, ${id}, 'member', now())`
  }
  for (const [id, name] of [['casa-a', 'Casa A'], ['casa-b', 'Casa B']])
    await sql`insert into organization (id, name, slug, kind, created_at) values (${id}, ${name}, ${id}, 'household', now())`
  await moveTo('casa-a')

  const openLeaveDialog = async () => {
    await wait(`Object.keys(document.querySelector('.household-leave') ?? {}).some(key => key.startsWith('__react'))`)
    await click('Leave household')
    await wait(`document.querySelector('dialog[open]') !== null`)
  }
  const confirm = () =>
    evaluate(`[...document.querySelectorAll('dialog[open] button')].find(b => b.textContent.trim() === 'Leave household').click(); true`)

  await browser(['open', `${base}/api/auth/get-session`])
  await useSession(userId)
  await browser(['set', 'viewport', '1440', '900'])
  await browser(['open', `${base}/household`])
  await heading('Casa A')
  await openLeaveDialog()
  await moveTo('casa-b')
  await confirm()
  await toast('You left Casa A.')
  assert.deepEqual(await names(), ['Casa B'])
  await heading('Casa B')
  assert.equal(await evaluate(`!!document.querySelector('main [role=alert]')`), false)
  await browser(['screenshot', artifact.replace(/\.json$/, '.png')])
  emit('a stale tab leaves only the household it shows, then shows the current one')

  await openLeaveDialog()
  await confirm()
  await toast('You left Casa B.')
  assert.deepEqual((await householdsForUser(userId)).map((row) => row.kind), ['personal'])
  emit('leaving the household on screen still works')

  const reopen = async () => {
    await moveTo('casa-a')
    await browser(['open', `${base}/household`])
    await heading('Casa A')
    await openLeaveDialog()
  }
  await reopen()
  await sql`delete from member where user_id = ${userId}`
  await confirm()
  await toast('You left Casa A.')
  emit('leaving after being removed elsewhere counts as having left')

  await reopen()
  await sql`update member set role = 'owner' where user_id = ${userId}`
  await confirm()
  await wait(`document.querySelector('main [role=alert]')?.textContent.includes("The owner can't leave")`)
  assert.deepEqual(await names(), ['Casa A'])
  emit('a refused leave keeps the household and says why')
}
