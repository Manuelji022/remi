// Acceptance criteria: ../HOUSEHOLD-INVITE-STALE.md
import { startMailbox } from './household-client.js'

export default async function scenario({ assert, browser, click, evaluate, wait, sql, userId, useSession, emit, artifact }) {
  const base = new URL(process.env.BETTER_AUTH_URL).origin
  const heading = (name) => wait(`document.querySelector('main h1')?.textContent === '${name}'`)
  const toast = (text) => wait(`document.querySelector('.toast-region').textContent.includes(${JSON.stringify(text)})`)
  const invited = async () =>
    Array.from(await sql`select organization_id, email from invitation order by email`, (row) => [row.organization_id, row.email])
  const moveTo = async (id) => {
    await sql`delete from member where user_id = ${userId}`
    await sql`insert into member (id, user_id, organization_id, role, created_at) values (${`m-${id}`}, ${userId}, ${id}, 'member', now())`
  }
  for (const [id, name, kind] of [['casa-a', 'Casa A', 'household'], ['casa-b', 'Casa B', 'household'], ['alone', 'Alone', 'personal']])
    await sql`insert into organization (id, name, slug, kind, created_at) values (${id}, ${name}, ${id}, ${kind}, now())`
  await moveTo('casa-a')

  const fill = async (email) => {
    await wait(`Object.keys(document.querySelector('[name=inviteEmail]') ?? {}).some(key => key.startsWith('__react'))`)
    await browser(['find', 'label', 'Email address', 'fill', email, '--exact'])
  }
  const mailbox = await startMailbox()
  try {
    await browser(['open', `${base}/api/auth/get-session`])
    await useSession(userId)
    await browser(['set', 'viewport', '1440', '900'])
    await browser(['open', `${base}/household`])
    await heading('Casa A')
    await fill('for-a@example.invalid')
    await moveTo('casa-b')
    await click('Send invitation')
    await toast('Your household changed. Nothing sent.')
    await heading('Casa B')
    assert.deepEqual(await invited(), [])
    assert.equal(mailbox.mail.length, 0)
    await browser(['screenshot', artifact.replace(/\.json$/, '.png')])
    emit('a stale tab invites nobody, says so and shows the current household')

    await fill('for-b@example.invalid')
    await click('Send invitation')
    await toast('Invitation sent.')
    assert.deepEqual(await invited(), [['casa-b', 'for-b@example.invalid']])
    assert.equal(mailbox.mail.length, 1)
    emit('inviting from the household on screen still works')

    await fill('after-leaving@example.invalid')
    await moveTo('alone')
    await click('Send invitation')
    await toast('Your household changed. Nothing sent.')
    await heading('Create your household')
    assert.equal(mailbox.mail.length, 1)
    emit('a tab left open after leaving says so and offers to create a household')
  } finally {
    mailbox.close()
  }
}
