// Acceptance criteria: ../ONBOARDING.md
export default async function scenario({ assert, browser, click, evaluate, wait, sql, userId, useSession, emit, artifact }) {
  const base = new URL(process.env.BETTER_AUTH_URL).origin
  const hydrated = (selector) =>
    wait(`Object.keys(document.querySelector('${selector}') ?? {}).some(key => key.startsWith('__react'))`)
  const button = (label) =>
    `[...document.querySelectorAll('main button')].find(b => b.textContent.trim() === '${label}')`
  const heading = (text) => wait(`document.querySelector('main h1')?.textContent === '${text}'`)

  await sql`delete from recipe`
  await browser(['open', `${base}/api/auth/get-session`])
  await useSession(userId)
  await browser(['set', 'viewport', '1440', '900'])

  await browser(['open', `${base}/onboarding`])
  await heading('Your week starts with your recipes.')
  assert.equal(await evaluate(`document.querySelector('main').textContent.includes('Hi, Synthetic')`), true)
  assert.equal(await evaluate(`document.querySelector('main').textContent.includes('Synthetic E2E')`), false)
  assert.equal(await evaluate(`!!document.querySelector('.site-header, footer')`), false)
  emit('welcome greets by first name, without the site header or footer')

  await browser(['open', `${base}/onboarding?step=done`])
  await wait(`location.search.includes('step=recipes') && !!document.querySelector('input[name=recipeName]')`)
  await hydrated('input[name=recipeName]')
  await wait(`${button('Continue')}?.disabled === true`)
  emit('nothing saved: done leads back to the recipes, and Continue is off')

  const save = async (name, slot) => {
    await browser(['fill', 'input[name=recipeName]', name])
    await evaluate(`(() => { const box = document.querySelector('input[type=checkbox][value=${slot}]'); if (!box.checked) box.click(); return true })()`)
    await evaluate(`document.querySelector('input[name=recipeName]').focus(); true`)
    await browser(['press', 'Enter'])
    await wait(`document.querySelector('input[name=recipeName]').value === ''`)
    await wait(`document.activeElement === document.querySelector('input[name=recipeName]')`)
  }
  await save('Lentils', 'lunch')
  await save('Omelette', 'dinner')
  await wait(`${button('Continue')}?.disabled === false`)
  const rows = await sql`select name from recipe order by name`
  assert.deepEqual(Array.from(rows, (row) => row.name), ['Lentils', 'Omelette'])
  emit('Enter saves and keeps focus on the name; Continue turns on')

  await evaluate(`${button('Continue')}.click(); true`)
  await wait(`!!${button('Generate my first menu')}`)
  await browser(['screenshot', artifact.replace(/\.json$/, '.png')])
  await evaluate(`${button('Generate my first menu')}.click(); true`)
  await wait(`location.pathname === '/weekly-menu-planner' && !!document.querySelector('dialog.plan-week[open]')`)
  await browser(['reload'])
  await hydrated('.planner-tools button')
  await wait(`!!document.querySelector('.planner-shell') && !document.querySelector('dialog[open]')`)
  emit('the first menu opens the schedule dialog, once')

  await browser(['open', `${base}/es/onboarding?step=recipes`])
  await heading('¿Qué cocinas en casa?')
  await hydrated('input[name=recipeName]')
  await evaluate(`${button('Continuar')}.click(); true`)
  await wait(`location.pathname === '/es/onboarding' && !!${button('Generar mi primer menú')}`)
  emit('Spanish keeps its copy and locale through the steps')
}
