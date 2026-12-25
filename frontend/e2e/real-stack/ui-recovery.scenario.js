// Acceptance criteria: ../UI-RECOVERY.md
export default async function scenario({ assert, browser, click, evaluate, wait, sql, userId, useSession, seedDeterministicFixture, emit, artifact }) {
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

  await check('the Google button works again after Back', async () => {
    const google = `[...document.querySelectorAll('button')].find(b => /Google|Connecting/.test(b.textContent))`
    await browser(['open', `${base}/login`])
    await hydrated('input[name=email]')
    // A redirect that stays on this page stands in for leaving for Google.
    const pattern = `${base}/api/auth/sign-in/social`
    await browser(['network', 'route', pattern, '--body', JSON.stringify({ redirect: true, url: `${base}/login#google` })])
    await evaluate(`${google}.click(); true`)
    await wait(`location.hash === '#google' && ${google}.disabled`)
    await evaluate("window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })); true")
    await wait(`!${google}.disabled`)
    await browser(['network', 'unroute', pattern])
  })

  await check('a password that cannot be saved says so', async () => {
    await browser(['open', `${base}/reset-password?token=synthetic`])
    await hydrated('input[name=password]')
    const pattern = `${base}/api/auth/reset-password`
    await browser(['network', 'route', pattern, '--abort'])
    await browser(['fill', 'input[name=password]', 'a-long-enough-password'])
    await click('Reset password')
    await wait(`document.querySelector('.auth-banner')?.textContent.includes('Unable to save your new password.')`)
    await browser(['network', 'unroute', pattern])
  })

  await seedDeterministicFixture()
  await browser(['open', `${base}/api/auth/get-session`])
  await useSession(userId)
  const account = 'button[aria-haspopup="menu"][aria-label^="Account"]'
  const list = `[...document.querySelectorAll('button[aria-haspopup="dialog"]')].find(b => b.textContent.includes('Shopping list'))`
  const planner = async () => {
    await browser(['open', `${base}/weekly-menu-planner`])
    await hydrated(account)
  }

  await check('a menu opened by click starts on its first row after ArrowUp', async () => {
    await planner()
    const focusedRow = `[...document.querySelectorAll('.menu:popover-open [role^=menuitem]')].indexOf(document.activeElement)`
    await evaluate(`document.querySelector('${account}').focus(); true`)
    await browser(['press', 'ArrowUp'])
    await wait(`${focusedRow} > 0`)
    await browser(['press', 'Escape'])
    await wait(`!document.querySelector('.menu:popover-open')`)
    await browser(['click', account])
    await wait(`!!document.querySelector('.menu:popover-open')`)
    await wait(`${focusedRow} === 0`)
  })

  await check('focus returns to the opener after the list changes surface', async () => {
    await planner()
    await wait(`${list}?.disabled === false`)
    await evaluate(`${list}.focus(); ${list}.click(); true`)
    await wait(`!!document.querySelector('dialog.drawer[open]')`)
    await browser(['set', 'viewport', '1000', '900'])
    await wait(`!!document.querySelector('dialog[open]:not(.drawer)')`)
    await browser(['press', 'Escape'])
    await wait(`!document.querySelector('dialog[open]')`)
    await wait(`document.activeElement === ${list}`)
    await browser(['screenshot', artifact.replace(/\.json$/, '.png')])
  })

  await check('a tapped toast still leaves', async () => {
    await browser(['set', 'viewport', '1440', '900'])
    await sql`insert into "user" (id, name, email) values ('toast-owner', 'Owner', 'toast-owner@example.invalid')`
    await sql`insert into organization (id, name, slug, kind, created_at) values ('casa-toast', 'Casa', 'casa-toast', 'household', now())`
    await sql`insert into member (id, user_id, organization_id, role, created_at) values ('m-toast-owner', 'toast-owner', 'casa-toast', 'owner', now())`
    await sql`delete from member where user_id = ${userId}`
    await sql`insert into member (id, user_id, organization_id, role, created_at) values ('m-toast', ${userId}, 'casa-toast', 'member', now())`
    await browser(['open', `${base}/household`])
    await hydrated(account)
    await wait(`[...document.querySelectorAll('main button')].some(b => b.textContent.trim() === 'Leave household')`)
    await click('Leave household')
    await wait(`!!document.querySelector('dialog[open]')`)
    await evaluate(`[...document.querySelectorAll('dialog[open] button')].find(b => b.textContent.trim() === 'Leave household').click(); true`)
    await wait(`!!document.querySelector('.toast')`)
    // What a tap sends: a touch pointer, then the emulated mouse event.
    assert.equal(await evaluate(`(() => {
      const toast = document.querySelector('.toast')
      toast.dispatchEvent(new PointerEvent('pointerover', { pointerType: 'touch', bubbles: true }))
      toast.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }))
      return true
    })()`), true)
    await wait(`!document.querySelector('.toast')`)
  })

  assert.deepEqual(failed, [])
}
