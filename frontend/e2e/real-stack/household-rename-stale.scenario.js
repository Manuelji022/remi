// Acceptance criteria: ../HOUSEHOLD-RENAME-STALE.md
export default async function scenario({ assert, browser, click, evaluate, wait, sql, userId, useSession, emit, artifact }) {
  const base = new URL(process.env.BETTER_AUTH_URL).origin
  const heading = (name) => wait(`document.querySelector('main h1')?.textContent === '${name}'`)
  const names = async () =>
    (await sql`select name from organization where id in ('casa-a', 'casa-b') order by id`).map((row) => row.name)
  const moveTo = async (id) => {
    await sql`delete from member where user_id = ${userId}`
    await sql`insert into member (id, user_id, organization_id, role, created_at) values (${`m-${id}`}, ${userId}, ${id}, 'member', now())`
  }
  for (const [id, name] of [['casa-a', 'Casa A'], ['casa-b', 'Casa B']])
    await sql`insert into organization (id, name, slug, kind, created_at) values (${id}, ${name}, ${id}, 'household', now())`
  await moveTo('casa-a')

  const editor = `document.querySelector('input[name="householdName"]')`
  const openRename = async () => {
    await wait(`Object.keys(document.querySelector('button[aria-label="Rename household"]') ?? {}).some(key => key.startsWith('__react'))`)
    await click('Rename household')
    await wait(`${editor} !== null`)
  }
  const save = async (name) => {
    await browser(['find', 'label', 'Household name', 'fill', name, '--exact'])
    await click('Save name')
  }

  await browser(['open', `${base}/api/auth/get-session`])
  await useSession(userId)
  await browser(['set', 'viewport', '1440', '900'])
  await browser(['open', `${base}/household`])
  await heading('Casa A')
  await openRename()
  await moveTo('casa-b')
  await save('Renamed for A')
  await wait(`document.querySelector('main')?.textContent.includes("We couldn't save the name.")`)
  assert.deepEqual(await names(), ['Casa A', 'Casa B'])
  await heading('Casa B')
  assert.equal(await evaluate(`${editor} === null`), true)
  await browser(['screenshot', artifact.replace(/\.json$/, '.png')])
  emit('a stale tab renames nothing, says so and shows the current household')

  await openRename()
  assert.equal(await evaluate(`${editor}.value`), 'Casa B')
  await save('Casa Nueva')
  await heading('Casa Nueva')
  assert.deepEqual(await names(), ['Casa A', 'Casa Nueva'])
  emit('renaming the household on screen still works')
}
