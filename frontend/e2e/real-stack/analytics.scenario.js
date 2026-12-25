import postgres from 'postgres'
import { readFile } from 'node:fs/promises'

export default async function scenario({ assert, browser, evaluate, wait, click, open, seedRecipes, withRecipeTableHidden, emit, artifact }) {
  const base = process.env.BETTER_AUTH_URL
  const sql = postgres(process.env.DATABASE_URL, { max: 1 })
  const email = 'analytics-email@example.invalid'
  const password = 'analytics-password-marker'
  const marker = 'analytics-private-marker'
  const client = () => evaluate('JSON.parse(localStorage.getItem("analytics-test-events") ?? "[]")')
  const server = async () => {
    const data = await readFile(process.env.REMI_ANALYTICS_TEST_LOG, 'utf8')
    return data.trim().split('\n').filter(Boolean).flatMap(line => JSON.parse(line).batch)
  }
  const go = path => browser(['open', `${base}${path}`])
  const openPlanner = async () => {
    await go('/weekly-menu-planner')
    await wait(`Array.from(document.querySelectorAll('button')).some(b => b.textContent.trim() === 'Plan week' && !b.disabled)`)
  }
  const post = (path, body) => evaluate(`fetch('/api/auth/${path}', {method: 'POST', headers: {'content-type': 'application/json'}, body: ${JSON.stringify(JSON.stringify(body))}}).then(r => r.json())`)
  const untilEvent = async (name, count = 1) => {
    for (let i = 0; i < 40; i++) {
      if ((await server()).filter(e => e.event === name).length >= count) return
      await new Promise(resolve => setTimeout(resolve, 150))
    }
    assert.fail(`Missing server event: ${name}`)
  }
  const press = (label) => evaluate(`Array.from(document.querySelectorAll('button')).find(b => b.textContent.trim() === ${JSON.stringify(label)}).click(); true`)
  const openSchedule = async () => {
    await click('Plan week')
    await wait('!!document.querySelector("dialog.plan-week[open] .plan-week-generate:not(:disabled)")')
  }
  const preview = async (changeSchedule = false) => {
    await openSchedule()
    if (changeSchedule) {
      await evaluate(`(() => {
        const group = document.querySelector('dialog.plan-week [role=radiogroup]');
        Array.from(group.querySelectorAll('[role=radio]')).find(button => button.textContent.trim() === 'Office').click();
        return true;
      })()`)
    }
    await press('Generate menu')
    await wait('!!document.querySelector(".planner-ai-preview .review-swap:not(:disabled)")')
  }
  const replaceRecipe = () => evaluate(`(() => {
    document.querySelector('.review-swap').click();
    const menu = document.querySelector('.menu:popover-open');
    const current = menu.querySelector('[role=menuitemradio][aria-checked=true]');
    const alternative = Array.from(menu.querySelectorAll('[role=menuitemradio]')).find(el => el !== current && el.textContent.trim() !== 'No recipe');
    if (!current || !alternative) return false;
    alternative.click();
    return true;
  })()`)

  try {
    await go(`/signup?marker=${marker}#${marker}`)
    await wait('!!document.querySelector("#analytics-notice")')
    assert.equal(await evaluate('window.analyticsFixture'), true)
    assert.deepEqual(await client(), [])
    assert.equal(await evaluate(`performance.getEntriesByType('resource').some(e => e.name.includes('module.no-external'))`), false)
    assert((await post('sign-up/email', { email: 'no-consent@example.invalid', password, name: marker })).user?.id)
    await click('Decline analytics')
    const untracked = await post('sign-up/email', { email: 'declined@example.invalid', password, name: marker })
    assert(untracked.user?.id)
    assert.deepEqual(await server(), [])
    await go(`/signup?marker=${marker}#${marker}`)
    await wait('!!document.querySelector("#analytics-settings")')
    assert.equal(await evaluate('!!document.querySelector("#analytics-notice")'), false)
    await click('Analytics settings')
    await click('Allow analytics')
    await wait('JSON.parse(localStorage.getItem("analytics-test-events") ?? "[]").some(e => e.event === "$pageview")')
    const anonymous = (await client()).find(e => e.event === '$pageview').properties.distinct_id
    const registered = await post('sign-up/email', { email, password, name: marker })
    const id = registered.user.id
    await untilEvent('user_signed_up')
    assert((await post('sign-in/email', { email, password })).twoFactorRedirect)
    assert.equal((await server()).some(e => e.event === 'user_logged_in'), false)
    await post('two-factor/send-otp', {})
    const [{ value }] = await sql`select value from verification where identifier like '2fa-otp-%' order by created_at desc limit 1`
    assert((await post('two-factor/verify-otp', { code: value.split(':')[0] })).user?.id)
    await untilEvent('user_logged_in')
    await go('/onboarding?step=recipes')
    await wait(`JSON.parse(localStorage.getItem("analytics-test-events")).some(e => e.event === '$identify' && e.properties.distinct_id === ${JSON.stringify(id)})`)
    const identify = (await client()).find(e => e.event === '$identify')
    assert.equal(identify.properties.$anon_distinct_id, anonymous)
    for (const event of ['user_signed_up', 'user_logged_in']) {
      assert.equal((await server()).find(e => e.event === event).distinct_id, id)
    }
    emit('Denied signup not tracked; consented registration and completed 2FA use the same ID as browser identify')

    await post('sign-out', {})
    await go('/')
    await wait(`JSON.parse(localStorage.getItem("analytics-test-events")).some(e => e.event === '$pageview' && e.properties.$pathname === '/')`)
    const loggedOut = (await client()).find(e => e.event === '$pageview' && e.properties.$pathname === '/')
    assert.notEqual(loggedOut.properties.distinct_id, id)
    assert.notEqual(loggedOut.properties.distinct_id, anonymous)
    emit('Logout does not attach subsequent guest page views to the account or pre-login identity')

    await seedRecipes({ lunch: ['Synthetic lunch', marker, 'Other lunch'], dinner: ['Synthetic dinner', 'One more dinner', 'Extra dinner'] })
    await open(undefined, 'Plan week')
    await openSchedule()
    await withRecipeTableHidden(async () => {
      await press('Generate menu')
      await untilEvent('plan_generation_failed')
    })
    const [failure] = (await server()).filter(e => e.event === 'plan_generation_failed')
    assert.equal(failure.properties.error_category, 'unexpected')
    await openPlanner()
    await preview()
    await untilEvent('plan_preview_generated')
    assert.equal((await server()).some(e => e.event === 'plan_generated'), false)
    assert.equal(await replaceRecipe(), true)
    await press('Save menu')
    await untilEvent('plan_generated')
    assert.equal((await server()).filter(e => e.event === 'plan_generated').length, 1)
    assert.equal((await server()).some(e => e.event === 'plan_updated'), false)
    await click('Shopping list')
    await wait('JSON.parse(localStorage.getItem("analytics-test-events")).some(e => e.event === "shopping_list_viewed")')
    await openPlanner()
    await preview(true)
    await press('Replace menu')
    await untilEvent('plan_updated')
    await untilEvent('plan_generated', 2)
    await go('/onboarding?step=recipes')
    await wait('!!document.querySelector(".recipe-row button")')
    await browser(['click', '.recipe-row:first-child button'])
    await wait('JSON.parse(localStorage.getItem("analytics-test-events")).some(e => e.event === "recipe_viewed")')
    emit('Failed and successful previews, accepted saves, edits and feature opens are measured separately')

    const outgoing = [...await client(), ...await server()]
    const wire = JSON.stringify(outgoing)
    for (const secret of [email, password, marker, 'Synthetic lunch', 'authorization', '$referrer', '$set_once']) assert(!wire.includes(secret), secret)
    assert(outgoing.some(e => e.event === '$pageview' && e.properties.$session_id && e.properties.$browser && e.properties.$device_type))
    assert(outgoing.some(e => e.event === 'recipe_replaced'))
    await go(`/reset-password?token=${marker}`)
    await wait(`JSON.parse(localStorage.getItem('analytics-test-events')).some(e => e.properties?.$pathname === '/reset-password')`)
    assert(!(JSON.stringify(await client())).includes(marker))
    await browser(['set', 'viewport', '390', '844'])
    await click('Analytics settings')
    await browser(['screenshot', `${artifact.replace(/\.json$/, '')}.png`])
    await click('Decline analytics')
    const before = (await client()).length
    const beforeServer = (await server()).length
    await openPlanner()
    await preview()
    await new Promise(resolve => setTimeout(resolve, 1200))
    assert.equal((await client()).length, before)
    assert.equal((await server()).length, beforeServer)
    assert.equal(await evaluate(`Object.keys(localStorage).some(key => key.startsWith('ph_remi_analytics'))`), false)
    emit('Outbound payloads exclude sensitive inputs; withdrawal stops new browser and server events', outgoing.map(e => e.event))
  } finally {
    await sql.end()
  }
}
