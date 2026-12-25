// Acceptance criteria: ../SMALL-FIXES.md
export default async function scenario({ assert, browser, click, evaluate, wait, sql, userId, useSession, emit, artifact }) {
  const base = new URL(process.env.BETTER_AUTH_URL).origin
  const hydrated = (selector) =>
    wait(`Object.keys(document.querySelector('${selector}') ?? {}).some(key => key.startsWith('__react'))`)
  const failed = []
  const check = async (name, run) => {
    try {
      await run()
      emit(name)
    } catch (error) {
      console.log(`FAILED CHECK ${name}: ${error.message}`)
      failed.push(name)
    }
  }
  await browser(['set', 'viewport', '1440', '900'])

  await check('an install offer made on another page reaches the landing page', async () => {
    await browser(['open', `${base}/login`])
    await hydrated('input[name=email]')
    await evaluate("window.dispatchEvent(new Event('beforeinstallprompt', { cancelable: true })); true")
    // A move inside the app: a reload would drop the offer.
    await evaluate(`document.querySelector('a.auth-wordmark').click(); true`)
    await wait(`!!document.querySelector('.landing-install')`)
    await wait(`!!document.querySelector('.landing-install-now button')`)
  })

  await browser(['open', `${base}/api/auth/get-session`])
  await useSession(userId)

  await check('the done screen points to Add recipes', async () => {
    await browser(['open', `${base}/onboarding?step=done`])
    await wait(`!!document.querySelector('.intro-note')`)
    assert.equal(
      await evaluate(`document.querySelector('.intro-note').textContent`),
      'You can edit your recipes any time with “Add recipes” in the planner.',
    )
  })

  await check('a household named with dollar signs is shown as written', async () => {
    const name = 'Ca$$a $& B'
    await sql`insert into "user" (id, name, email) values ('dollar-owner', 'Owner', 'dollar-owner@example.invalid')`
    await sql`insert into organization (id, name, slug, kind, created_at) values ('casa-dollar', ${name}, 'casa-dollar', 'household', now())`
    await sql`insert into member (id, user_id, organization_id, role, created_at) values ('m-dollar-owner', 'dollar-owner', 'casa-dollar', 'owner', now())`
    await sql`delete from member where user_id = ${userId}`
    await sql`insert into member (id, user_id, organization_id, role, created_at) values ('m-dollar', ${userId}, 'casa-dollar', 'member', now())`
    await browser(['open', `${base}/household`])
    await hydrated('button[aria-haspopup="menu"]')
    await wait(`[...document.querySelectorAll('main button')].some(b => b.textContent.trim() === 'Leave household')`)
    await click('Leave household')
    await wait(`!!document.querySelector('dialog[open]')`)
    const dialog = await evaluate(`document.querySelector('dialog[open]').textContent`)
    assert(dialog.includes(name), dialog)
    await browser(['screenshot', artifact.replace(/\.json$/, '.png')])
  })

  assert.deepEqual(failed, [])
}
