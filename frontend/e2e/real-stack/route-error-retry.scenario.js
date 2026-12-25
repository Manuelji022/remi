// Acceptance criteria: ../ROUTE-ERROR-RETRY.md
export default async function scenario({ assert, browser, click, evaluate, wait, userId, useSession, withSessionTableHidden, emit, artifact }) {
  const base = new URL(process.env.BETTER_AUTH_URL).origin
  const serverFns = '**/_serverFn/**'
  const errorShown = () => wait(`document.querySelector('main h1')?.textContent === 'Something went wrong'`)
  const hydrated = (selector) =>
    wait(`Object.keys(document.querySelector('${selector}') ?? {}).some(key => key.startsWith('__react'))`)
  const planner = () =>
    wait(`[...document.querySelectorAll('button')].some(b => b.textContent.trim() === 'Plan week' && !b.disabled)`)
  const requests = async () =>
    (await browser(['network', 'requests', '--filter', '_serverFn'])).requests.length

  await browser(['open', `${base}/api/auth/get-session`])
  await useSession(userId)
  await browser(['set', 'viewport', '1440', '900'])
  await browser(['open', `${base}/household`])
  await hydrated('.header-planner')

  await browser(['network', 'route', serverFns, '--abort'])
  await evaluate(`document.querySelector('.header-planner').click(); true`)
  await errorShown()
  await browser(['screenshot', artifact.replace(/\.json$/, '.png')])

  const before = await requests()
  await click('Try again')
  await evaluate('new Promise(resolve => setTimeout(resolve, 1500))')
  await errorShown()
  assert((await requests()) > before, 'Try again did not call the server')
  emit('retrying while unreachable asks the server again and keeps the error')

  await browser(['network', 'unroute', serverFns])
  await click('Try again')
  await planner()
  assert.equal(await evaluate('location.pathname'), '/weekly-menu-planner')
  emit('retrying after a failed navigation loads the page')

  await withSessionTableHidden(async () => {
    await browser(['open', `${base}/household`])
    await errorShown()
    await hydrated('main button')
  })
  await click('Try again')
  await wait(`document.querySelector('.household-leave, main h1') !== null && document.querySelector('main h1')?.textContent !== 'Something went wrong'`)
  assert.equal(await evaluate('location.pathname'), '/household')
  emit('retrying after a failed server render loads the page')
}
