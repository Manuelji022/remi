/* global browser, emit */
// Run through agent_browser_code with ai-weekly-menu.init.js loaded.
const base = 'http://127.0.0.1:3101'
const fixture = 'window.aiWeeklyMenuFixture'
const dialogSelector = 'dialog[aria-labelledby="ai-generation-title"]'
const dialog = `document.querySelector(${JSON.stringify(dialogSelector)})`
const previewSelector = '.planner-ai-preview'
const preview = `document.querySelector(${JSON.stringify(previewSelector)})`
const generateAnotherButton = `[...${preview}.querySelectorAll('.planner-ai-preview-actions button')].find(button => /Generate another|Generar otra/.test(button.textContent))`
const firstDinnerSlot = `${previewSelector} .delay-1 .meal-slot:last-child`
// The swap button of Monday's dinner; its menu rows are role=menuitemradio.
const firstDayDinnerSelector = `${firstDinnerSlot} .meal-swap`
// In-page swap: the pointer-driven steps above race the popover's open and close
// animation when many scenarios run back to back, so only the first scenario uses them.
const swapDinnerInPage = (name) => [[
  'eval',
  `(async () => {
    const until = async (label, test) => { for (let i = 0; i < 100; i++) { const value = test(); if (value) return value; await new Promise(resolve => setTimeout(resolve, 50)) } throw new Error('swap: ' + label) }
    document.querySelector(${JSON.stringify(firstDayDinnerSelector)}).click()
    const row = await until('menu row', () => [...document.querySelectorAll('.menu:popover-open [role="menuitemradio"]')].find(item => item.textContent.includes(${JSON.stringify(name)})))
    row.click()
    await until('name updated', () => document.querySelector(${JSON.stringify(`${firstDinnerSlot} .meal-name`)}).textContent === ${JSON.stringify(name)})
    await until('menu closed', () => [...document.querySelectorAll('.menu')].every(menu => getComputedStyle(menu).display === 'none'))
    return true
  })()`,
]]
const firstDinnerName = `${preview}.querySelector(${JSON.stringify(`${firstDinnerSlot} .meal-name`)}).textContent`
const swapDinnerTo = (name) => [
  // Centre the button: scrollintoview parks it under the sticky header.
  ['eval', `document.querySelector(${JSON.stringify(firstDayDinnerSelector)}).scrollIntoView({ block: 'center' })`],
  ['find', 'role', 'button', 'click', '--name', 'Swap Monday dinner', '--exact'],
  // Wait until the open menu is placed (focus moves in only then), has stopped growing,
  // and its first row is the topmost element at its centre.
  ['wait', '--fn', `(() => { const row = document.querySelector('.menu:popover-open [role="menuitemradio"]'); const menu = row?.closest('.menu'); if (!menu?.contains(document.activeElement) || menu.getAnimations().length) return false; const box = row.getBoundingClientRect(); return document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2)?.closest('[role="menuitemradio"]') === row })()`],
  ['find', 'role', 'menuitemradio', 'click', '--name', name, '--exact'],
  // The popover fades out before it leaves the top layer; wait so it cannot cover the next click.
  ['wait', '--fn', `[...document.querySelectorAll('.menu')].every(menu => getComputedStyle(menu).display === 'none')`],
  ['wait', '--fn', `${firstDinnerName}===${JSON.stringify(name)}`],
  // Go back to the top so later scrollintoview clicks start from a known position.
  ['eval', 'window.scrollTo(0, 0)'],
]
const noticeDialog = `document.querySelector('dialog[aria-labelledby="ai-recipes-needed-title"]')`
const discardDialog = `document.querySelector('dialog[aria-labelledby="ai-preview-discard-title"]')`
const skeleton = `document.querySelector('.planner-ai-skeleton')`
const shell = 'document.querySelector(".planner-shell")'
const generationCount = `${fixture}.generationRequests.length`
const saveCount = `${fixture}.saveRequests.length`
const click = (name) => ['find', 'role', 'button', 'click', '--name', name, '--exact']
const textButton = (scope, labels) =>
  `Array.from(${scope}.querySelectorAll('button')).find(button => ${JSON.stringify(labels)}.some(label => button.textContent.includes(label)))`
const acceptButton = textButton(preview, [
  'Accept and save menu',
  'Aceptar y guardar menú',
])
const discardButton = textButton(discardDialog, [
  'Discard generated preview',
  'Descartar la vista previa generada',
])
const confirmScheduleButton = `Array.from(${dialog}.querySelectorAll('button')).find(button => button.textContent.includes('Confirm schedule and generate'))`
const wait = (condition) => ['wait', '--fn', condition]
const text = (value) => ['wait', '--text', value]
const waitPreviewAcceptable = () =>
  wait(`${preview} && ${acceptButton} && !${acceptButton}.disabled`)
// CDP eval serializes the completion value; returning a React-owned DOM node can
// overflow its object graph. Harness steps are side effects/assertions, so return
// a JSON-safe scalar while allowing thrown assertion errors to propagate.
const evaluate = (source) => ['eval', `(() => { ${source}; return true })()`]
const evaluateAsync = (source) => ['eval', `(async () => { ${source}; return true })()`]
const open = (fixtureScenario, locale = '', mockScenario) => [
  'open',
  `${base}${locale}/weekly-menu-planner?scenario=${fixtureScenario}${mockScenario ? `&mock=${mockScenario}` : ''}`,
]
const assert = (condition, message) =>
  evaluate(`(() => {
    if (!(${condition})) throw new Error(${JSON.stringify(message)});
    return { verdict: 'PASS', check: ${JSON.stringify(message)} };
  })()`)

async function scenario(name, steps) {
  const segments = Array.isArray(steps[0]?.[0]) ? steps : [steps]
  const run = async (args, stdin) => {
    const result = await browser({ args, stdin, timeoutMs: 60000 })
    if (!result.success) {
      emit({ scenario: name, verdict: 'FAIL', error: result.error, data: result.data })
      throw new Error(name)
    }
  }
  for (const segment of segments) {
    let commands = []
    const flush = async () => {
      if (commands.length === 0) return
      await run(['batch', '--bail'], JSON.stringify(commands))
      commands = []
    }
    for (const step of segment) {
      if (step[0] === 'back') {
        await flush()
        await run(['back'])
        await run(['get', 'url'])
        await run(['snapshot', '-i'])
        continue
      }
      if (step[0] === 'find' && step.includes('Confirm schedule and generate')) {
        commands.push(['wait', '--text', 'Review next week’s schedule'], step)
      } else if (['click', 'select'].includes(step[0])) {
        commands.push(['scrollintoview', step[1]], step)
      } else {
        commands.push(...(['eval', 'open'].includes(step[0]) ? [step, ['get', 'url']] : [step]))
      }
    }
    await flush()
  }
  emit({ scenario: name, verdict: 'PASS' })
}

await scenario('schedule dialog contains keyboard focus and Escape restores its opener', [
  open('ready'),
  wait(`${shell}.innerText.includes('Saved dinner')`),
  evaluate(`window.__dialogOpener = [...document.querySelectorAll('button')].find(button => button.textContent.trim()==='Regenerate menu')`),
  click('Regenerate menu'),
  text("Review next week’s schedule"),
  ['press', 'Tab'],
  assert(`${dialog} && ${dialog}.contains(document.activeElement)`, 'keyboard Tab remains inside the schedule dialog'),
  ['press', 'Shift+Tab'],
  assert(`${dialog} && ${dialog}.contains(document.activeElement)`, 'keyboard Shift+Tab remains inside the schedule dialog'),
  ['press', 'Escape'],
  assert(`!${dialog} && document.activeElement===window.__dialogOpener`, 'Escape closes schedule dialog and restores focus to the exact opener element'),
])

await scenario('schedule preparation retains the opener for Escape focus restoration', [
  open('ready'),
  wait(`${shell}.innerText.includes('Saved dinner')`),
  evaluate(`window.__dialogOpener = [...document.querySelectorAll('button')].find(button => button.textContent.trim()==='Regenerate menu'); ${fixture}.holdTargetLoad=true`),
  click('Regenerate menu'),
  wait(`${fixture}.pendingTargetLoad`),
  assert(`!${dialog} && window.__dialogOpener.disabled`, 'the dialog opener becomes disabled while schedule preparation is pending'),
  evaluate(`${fixture}.releaseTargetLoad()`),
  text("Review next week’s schedule"),
  ['press', 'Escape'],
  assert(`!${dialog} && document.activeElement===window.__dialogOpener`, 'Escape restores focus to the exact opener after asynchronous preparation'),
])

await scenario('generation retry restores Escape focus to the stable schedule header trigger', [
  open('ready'),
  wait(`${shell}.innerText.includes('Saved dinner')`),
  evaluate(`window.__stableScheduleTarget = [...document.querySelectorAll('button.planner-generate')].find(button => button.textContent.trim() === 'Regenerate menu'); ${fixture}.failGeneration=true`),
  click('Regenerate menu'),
  click('Confirm schedule and generate'),
  text('Could not generate next week’s menu'),
  wait(`document.querySelector('[role="alert"] button') && !document.querySelector('[role="alert"] button').disabled`),
  evaluate(`${fixture}.failGeneration=false; window.__retryTrigger = document.querySelector('[role="alert"] button')`),
  click('Retry generation'),
  text("Review next week’s schedule"),
  assert(`!window.__retryTrigger.isConnected && ${dialog}`, 'retry trigger is removed while its schedule dialog is open'),
  ['press', 'Escape'],
  assert(`!${dialog} && document.activeElement===window.__stableScheduleTarget`, 'Escape returns focus to the stable schedule header trigger, not the removed retry trigger'),
])

await scenario('schedule confirmation is required; accept alone persists next week', [
  open('ready'),
  wait(`${shell}.innerText.includes('Saved dinner')`),
  click('Regenerate menu'),
  text("Review next week’s schedule"),
  assert(
    `${dialog} && ${dialog}.querySelectorAll('.panel-day-card').length===7 && ${generationCount}===0 && ${saveCount}===0`,
    'all seven days require explicit confirmation before network generation',
  ),
  click('Confirm schedule and generate'),
  wait(`${preview} !== null`),
  assert(
    `${fixture}.generationRequests.length===1 && ${fixture}.saveRequests.length===0 && ${preview}.querySelectorAll('.day-card').length===7 && JSON.stringify(${fixture}.generationRequests[0].payload).includes(${fixture}.targetWeekStart)`,

    'fresh complete preview targets next week and does not save',
  ),
  assert(
    `!JSON.stringify(${fixture}.generationRequests[0].payload).includes(${fixture}.userId) && JSON.stringify(${fixture}.generationRequests[0].payload).includes(Intl.DateTimeFormat().resolvedOptions().timeZone)`,
    'client request contains its IANA calendar timezone but no account identity',
  ),
  wait(`${preview}.querySelector(${JSON.stringify(firstDayDinnerSelector)}) !== null`),
  ...swapDinnerTo('Mushroom barley bowl'),
  assert(
    `${firstDinnerName}==='Mushroom barley bowl' && ${preview}.querySelector(${JSON.stringify(firstDayDinnerSelector)}).closest('.meal-slot').querySelector('.meal-name').textContent==='Mushroom barley bowl'`,
    'preview assignments can be manually changed in the first day dinner slot to an owned dinner recipe',
  ),
  waitPreviewAcceptable(),
  click('Accept and save menu'),
  text('Weekly Menu saved.'),
  assert(
    `${fixture}.saveRequests.length===1 && JSON.stringify(${fixture}.saveRequests[0].payload).includes(${fixture}.targetWeekStart) && JSON.stringify(${fixture}.saveRequests[0].payload).includes('saved-dinner-alternative')`,

    'explicit acceptance is the first persistence request and saves next week',
  ),
])

await scenario('accept waits for the saved target menu and owned recipe catalog', [
  open('ready'),
  wait(`${shell}.innerText.includes('Saved dinner')`),
  click('Regenerate menu'),
  text("Review next week’s schedule"),
  evaluate(`${fixture}.holdTargetLoad=true`),
  click('Confirm schedule and generate'),
  wait(`${preview} !== null && ${fixture}.pendingTargetLoad`),
  assert(
    `${acceptButton}.disabled && ${saveCount}===0`,
    'acceptance remains disabled while the target week and catalog are loading',
  ),
  evaluate(`(() => { ${fixture}.holdTargetLoad=false; ${fixture}.releaseTargetLoad(); return true })()`),
  waitPreviewAcceptable(),
  click('Accept and save menu'),
  text('Weekly Menu saved.'),
  assert(`${saveCount}===1`, 'the preview is accepted after its target recipe catalog is ready'),
])

await scenario('an unsaved target schedule starts all-at-home, not from current week', [
  open('ready'),
  wait(`${shell}.innerText.includes('Saved dinner')`),
  assert(`${shell}.querySelector('.day-card-header .badge')?.textContent==='Office'`, 'current week fixture has Office context'),
  click('Regenerate menu'),
  text("Review next week’s schedule"),
  assert(
    `${dialog}.querySelector('.panel-day-card:first-child button[aria-pressed][aria-pressed="true"]')===null`,
    'unsaved next week does not inherit current week Office schedule',
  ),
  assert(
    `${dialog}.querySelectorAll('.panel-day-card button[aria-pressed][aria-pressed="true"]').length===0`,
    'unsaved next week begins with no Office or Eat Out days',
  ),
  ['click', `${dialogSelector} .panel-day-card:first-child button[aria-pressed]:first-child`],
  assert(
    `${dialog}.querySelector('.panel-day-card:first-child button[aria-pressed]:first-child').getAttribute('aria-pressed')==='true' && ${dialog}.querySelector('.panel-day-card:first-child [role="radio"][aria-checked="true"]').textContent.includes('Dinner')`,
    'Office covers lunch and leaves Dinner planned at home',
  ),
  ['click', `${dialogSelector} .panel-day-card:nth-child(2) button[aria-pressed]:nth-child(2)`],
  wait(`${dialog}.querySelector('.panel-day-card:nth-child(2) button[aria-pressed]:nth-child(2)').getAttribute('aria-pressed')==='true'`),
  ['click', `${dialogSelector} .panel-day-card:nth-child(2) [role="radio"]:nth-child(2)`],
  assert(
    `${dialog}.querySelector('.panel-day-card:nth-child(2) button[aria-pressed][aria-pressed="true"]').textContent.includes('Eat out') && ${dialog}.querySelector('.panel-day-card:nth-child(2) [role="radio"][aria-checked="true"]').textContent.includes('Dinner')`,
    'Eat Out keeps the chosen home planning scope without packed-lunch behavior',
  ),
  click('Cancel'),
  assert(`${generationCount}===0 && ${saveCount}===0`, 'cancelling schedule confirmation sends no requests'),
])

await scenario('saved target-week schedule is prefilled for all seven-day confirmation', [
  open('target-saved'),
  wait(`${shell}.innerText.includes('Saved dinner')`),
  click('Regenerate menu'),
  text("Review next week’s schedule"),
  assert(
    `${dialog}.querySelector('.panel-day-card:first-child button[aria-pressed][aria-pressed="true"]')?.textContent.includes('Office') && ${dialog}.querySelector('.panel-day-card:nth-child(2) button[aria-pressed][aria-pressed="true"]')?.textContent.includes('Eat out') && ${dialog}.querySelector('.panel-day-card:nth-child(2) [role="radio"][aria-checked="true"]')?.textContent.includes('Lunch')`,
    'target week schedule, including Eat Out home scope, is prefilled from target week only',
  ),
  assert(`${generationCount}===0 && ${saveCount}===0`, 'opening confirmation itself does not generate or persist'),
])

await scenario('discard and edit schedule guard the fresh preview', [
  open('ready'),
  wait(`${shell}.innerText.includes('Saved dinner')`),
  click('Regenerate menu'),
  click('Confirm schedule and generate'),
  wait(`${preview} !== null`),
  click('Discard preview'),
  text('Discard this generated preview?'),
  assert(`${preview} !== null && ${saveCount}===0`, 'discard warning keeps preview and saved menu'),
  click('Keep preview'),
  waitPreviewAcceptable(),
  ...swapDinnerInPage('Mushroom barley bowl'),
  assert(
    `${firstDinnerName}==='Mushroom barley bowl'`,
    'manual recipe swap is in place before schedule edits',
  ),
  click('Edit target schedule'),
  text("Review next week’s schedule"),
  ['click', `${dialogSelector} .panel-day-card:first-child button[aria-pressed]:first-child`],
  assert(`${preview}===null && ${generationCount}===1 && ${saveCount}===0`, 'changing the schedule hides the stale preview without saving'),
  click('Cancel'),
  assert(
    `${preview}!==null && ${firstDinnerName}==='Mushroom barley bowl' && ${saveCount}===0`,
    'cancel restores the preview with its manual recipe swap and does not save',
  ),
  click('Edit target schedule'),
  text("Review next week’s schedule"),
  ['click', `${dialogSelector} .panel-day-card:first-child button[aria-pressed]:first-child`],
  assert(`${preview}===null && ${generationCount}===1 && ${saveCount}===0`, 'schedule edit invalidates stale preview without saving'),
  evaluate(`${fixture}.failGeneration=true`),
  click('Confirm schedule and generate'),
  text('Could not generate next week’s menu'),
  assert(`${preview}===null && ${generationCount}===2 && ${saveCount}===0`, 'failed changed-schedule regeneration never restores the stale preview'),
  evaluate(`${fixture}.failGeneration=false`),
  click('Retry generation'),
  text("Review next week’s schedule"),
  click('Confirm schedule and generate'),
  wait(`${preview} !== null && ${generationCount}===3`),
  click('Discard preview'),
  click('Discard generated preview'),
  assert(`${preview}===null && ${saveCount}===0`, 'confirmed discard removes preview without persistence'),
])

await scenario('route navigation protects a preview stashed by schedule editing', [
  open('target-saved'),
  wait(`${shell}.innerText.includes('Saved dinner')`),
  evaluateAsync(`
    const waitFor = (label, predicate) => new Promise((resolve, reject) => {
      const started = Date.now()
      const poll = () => {
        if (predicate()) resolve()
        else if (Date.now() - started > 12000) reject(new Error('timed out waiting for ' + label))
        else setTimeout(poll, 25)
      }
      poll()
    })
    const button = (name) => {
      const node = [...document.querySelectorAll('button')].find((item) => item.textContent.trim() === name)
      if (!node) throw new Error('missing button ' + name)
      node.click()
    }
    const link = (name) => {
      const node = name === 'Remi, home'
        ? document.querySelector('a[aria-label="Remi, home"]')
        : [...document.querySelectorAll('a')].find((item) => item.textContent.trim() === name)
      if (!node) throw new Error('missing link ' + name)
      node.click()
    }
    await waitFor('saved menu', () => ${shell}?.innerText.includes('Saved dinner'))
    button('Regenerate menu')
    await waitFor('schedule dialog', () => ${dialog}?.open)
    button('Confirm schedule and generate')
    await waitFor('editable dinner', () => Boolean(${preview}?.querySelector(${JSON.stringify(firstDayDinnerSelector)})))
    const dinner = ${preview}?.querySelector(${JSON.stringify(firstDayDinnerSelector)})
    if (!dinner) throw new Error('missing dinner swap button')
    dinner.click()
    await waitFor('swap menu', () => document.querySelector('[role="menuitemradio"]'))
    const alternative = [...document.querySelectorAll('[role="menuitemradio"]')].find(item => item.textContent.includes('Mushroom barley bowl'))
    if (!alternative) throw new Error('missing swap option')
    alternative.click()
    button('Edit target schedule')
    await waitFor('edit schedule dialog', () => ${dialog}?.open)
    const context = ${dialog}?.querySelector('.panel-day-card:first-child button[aria-pressed]:first-child')
    if (!context) throw new Error('missing schedule context')
    context.click()
    await waitFor('preview invalidation', () => !${preview})
    link('Remi, home')
    await waitFor('discard confirmation', () => document.querySelector('dialog[aria-labelledby="ai-preview-discard-title"]')?.open)
    if (!${dialog} || ${preview}) throw new Error('schedule edit state was not preserved')
    button('Discard generated preview')
    await waitFor('home route', () => location.pathname === '/')
    link('Plan my week')
    await waitFor('planner route', () => location.pathname.endsWith('/weekly-menu-planner'))
    await waitFor('clean state', () => !${preview} && !${dialog} && !document.querySelector('dialog[aria-labelledby="ai-preview-discard-title"]'))
  `),
  ['snapshot', '-i'],
])

await scenario('unchanged selected scope and failed regeneration preserve manual edits', [
  open('ready'),
  wait(`${shell}.innerText.includes('Saved dinner')`),
  click('Regenerate menu'),
  click('Confirm schedule and generate'),
  wait(`${preview} !== null`),
  waitPreviewAcceptable(),
  ...swapDinnerInPage('Mushroom barley bowl'),
  click('Edit target schedule'),
  text('Review next week’s schedule'),
  ['click', `${dialogSelector} .panel-day-card:first-child [role="radio"][aria-checked="true"]`],
  click('Cancel'),
  assert(`${firstDinnerName}==='Mushroom barley bowl'`, 'selecting the effective scope and cancelling retains manual edits'),
  click('Edit target schedule'),
  evaluate(`${fixture}.failGeneration=true`),
  click('Confirm schedule and generate'),
  text('Could not generate next week’s menu'),
  assert(`${firstDinnerName}==='Mushroom barley bowl'`, 'failed unchanged regeneration retains manual edits'),
  waitPreviewAcceptable(),
  click('Accept and save menu'),
  text('Weekly Menu saved.'),
])

for (const fail of [false, true]) {
  await scenario(`route discard is blocked while acceptance settles (failure=${fail})`, [
    open('ready'),
    wait(`${shell}.innerText.includes('Saved dinner')`),
    click('Regenerate menu'),
    click('Confirm schedule and generate'),
    wait(`${preview} !== null`),
    waitPreviewAcceptable(),
    evaluate(`${fixture}.holdSave=true; ${fixture}.failSave=${fail}`),
    click('Accept and save menu'),
    wait(`${fixture}.pendingSave`),
    ['find', 'role', 'link', 'click', '--name', 'Remi, home', '--exact'],
    text('Wait for saving to finish before leaving or discarding this preview.'),
    assert(`${discardButton}.disabled`, 'Discard cannot proceed during acceptance'),
    ['press', 'Escape'],
    assert(`!document.querySelector('dialog[aria-labelledby="ai-preview-discard-title"]') && location.pathname.endsWith('/weekly-menu-planner')`, 'Escape cancels navigation during acceptance'),
    ['find', 'role', 'link', 'click', '--name', 'Remi, home', '--exact'],
    click('Keep preview'),
    assert(`location.pathname.endsWith('/weekly-menu-planner') && ${preview}!==null`, 'Keep cancels navigation and retains pending preview'),
    ['find', 'role', 'link', 'click', '--name', 'Remi, home', '--exact'],
    text('Wait for saving to finish before leaving or discarding this preview.'),
    evaluate(`${discardButton}.click()`),
    assert(`location.pathname.endsWith('/weekly-menu-planner') && ${preview}!==null`, 'disabled Discard does not navigate or remove the saving preview'),
    evaluate(`(() => { ${fixture}.holdSave=false; ${fixture}.releaseSave(); return true })()`),
    text(fail ? 'Could not confirm the preview was saved.' : 'Weekly Menu saved.'),
    assert(fail ? `${preview}!==null && !${discardButton}.disabled` : `${preview}===null && !${discardDialog}`, 'failure retains preview and enables explicit discard; success cancels pending navigation'),
    ...(fail ? [click('Discard generated preview'), ['wait', '--url', `${base}/`]] : [
      ['find', 'role', 'link', 'click', '--name', 'Remi, home', '--exact'],
      ['wait', '--url', `${base}/`],
    ]),
  ])
}

await scenario('same-target retry retains the confirmed draft schedule after provider failure', [
  open('ready'),
  wait(`${shell}.innerText.includes('Saved dinner')`),
  click('Regenerate menu'),
  text("Review next week’s schedule"),
  ['click', `${dialogSelector} .panel-day-card:first-child button[aria-pressed]:first-child`],
  evaluate(`${fixture}.failGeneration=true`),
  click('Confirm schedule and generate'),
  text('Could not generate next week’s menu'),
  assert(
    `${preview}===null && ${shell}.innerText.includes('Saved dinner') && ${generationCount}===1 && ${saveCount}===0`,
    'provider error preserves saved menu and never persists a fallback',
  ),
  evaluate(`${fixture}.failGeneration=false`),
  click('Retry generation'),
  text("Review next week’s schedule"),
  assert(
    `${generationCount}===1 && ${dialog}.querySelector('.panel-day-card:first-child button[aria-pressed][aria-pressed="true"]').textContent.includes('Office')`,
    'same-target retry preserves the confirmed draft schedule and still requires confirmation',
  ),
  click('Confirm schedule and generate'),
  wait(`${preview} !== null && ${generationCount}===2`),
  assert(`${saveCount}===0`, 'confirmed retry returns a preview and still waits for acceptance'),
])

for (const reason of ['in-progress']) {
  await scenario(`${reason} retry keeps the confirmed schedule draft`, [
    open('ready'),
    wait(`${shell}.innerText.includes('Saved dinner')`),
    click('Regenerate menu'),
    text('Review next week’s schedule'),
    ['click', `${dialogSelector} .panel-day-card:first-child button[aria-pressed]:first-child`],
    evaluate(`${fixture}.generationRejection=${JSON.stringify(reason)}`),
    click('Confirm schedule and generate'),
    wait(`document.querySelector('[role="alert"] button') && !document.querySelector('[role="alert"] button').disabled`),
    click('Retry generation'),
    text('Review next week’s schedule'),
    assert(`${dialog}.querySelector('.panel-day-card:first-child button[aria-pressed][aria-pressed="true"]')?.textContent.includes('Office')`, 'non-stale rejection retry retains Office draft'),
    click('Cancel'),
  ])
}

await scenario('retry after a failed generation across Monday loads the new target schedule', [
  open('retry-rollover'),
  wait(`${shell}.innerText.includes('Saved dinner')`),
  click('Regenerate menu'),
  text("Review next week’s schedule"),
  ['click', `${dialogSelector} .panel-day-card:first-child button[aria-pressed]:first-child`],
  evaluate(`${fixture}.failGeneration=true`),
  click('Confirm schedule and generate'),
  text('Could not generate next week’s menu'),
  assert(`${fixture}.retryRolledOver && ${generationCount}===1`, 'ordinary generation failure arrived after the controlled Sunday-to-Monday rollover'),
  wait(`document.querySelector('[role="alert"] button') && !document.querySelector('[role="alert"] button').disabled`),
  evaluate(`${fixture}.failGeneration=false`),
  click('Retry generation'),
  text("Review next week’s schedule"),
  assert(
    `${dialog}.querySelector('.panel-day-card:first-child button[aria-pressed][aria-pressed="true"]')===null && ${dialog}.querySelector('.panel-day-card:nth-child(2) button[aria-pressed][aria-pressed="true"]')?.textContent.includes('Eat out') && ${dialog}.querySelector('.panel-day-card:nth-child(2) [role="radio"][aria-checked="true"]')?.textContent.includes('Lunch')`,
    'retry uses the newly targeted saved schedule instead of the prior target draft',
  ),
  assert(
    `${fixture}.reads.some(read=>read.kind==='load' && read.weekStart===${fixture}.expectedAfterRollover)`,
    'the rolled-over retry loaded its actual new target week',
  ),
  click('Cancel'),
  assert(`${generationCount}===1 && ${saveCount}===0`, 'retry schedule confirmation does not generate or save until confirmed'),
])

await scenario('recipe edits are disabled and ignored while acceptance save is pending', [
  open('ready'),
  wait(`${shell}.innerText.includes('Saved dinner')`),
  click('Regenerate menu'),
  click('Confirm schedule and generate'),
  wait(`${preview} !== null`),
  waitPreviewAcceptable(),
  evaluate(`${fixture}.holdSave=true; ${fixture}.failSave=true`),
  click('Accept and save menu'),
  wait(`${fixture}.pendingSave`),
  assert(
    `${preview}.querySelector(${JSON.stringify(firstDayDinnerSelector)}).disabled && ${saveCount}===1`,
    'all preview recipe controls disable synchronously while acceptance is pending',
  ),
  evaluate(`(() => {
    window.__dinnerBeforeEdit = ${firstDinnerName};
    // The swap button is disabled while the save is pending; a click opens nothing.
    document.querySelector(${JSON.stringify(firstDayDinnerSelector)}).click();
    return true;
  })()`),
  evaluate(`(() => { ${fixture}.holdSave=false; ${fixture}.releaseSave(); return true })()`),
  text('Could not confirm the preview was saved.'),
  assert(
    `${firstDinnerName}===window.__dinnerBeforeEdit && ${firstDinnerName}!=='Mushroom barley bowl' && !JSON.stringify(${fixture}.saveRequests[0].payload).includes('saved-dinner-alternative')`,
    'pending-save change events cannot mutate the accepted menu snapshot or retained preview',
  ),
  evaluate(`${fixture}.failSave=false`),
  click('Retry saving menu'),
  text('Weekly Menu saved.'),
  assert(
    `${preview}===null && !JSON.stringify(${fixture}.saveRequests[1].payload).includes('saved-dinner-alternative')`,
    'retry persists the retained accepted state and discards no user edit',
  ),
])

await scenario('a successful Sunday preview remains editable and acceptable after Monday', [
  open('preview-rollover'),
  wait(`${shell}.innerText.includes('Saved dinner')`),
  click('Regenerate menu'),
  click('Confirm schedule and generate'),
  wait(`${preview} !== null`),
  waitPreviewAcceptable(),
  assert(`new Date().getDay()===0`, 'the successful preview arrives while the browser still sees Sunday'),
  evaluate(`${fixture}.advanceClock(2 * 60 * 1000)`),
  assert(`new Date().getDay()===1`, 'the browser clock crosses into Monday while preview is open'),
  ...swapDinnerInPage('Mushroom barley bowl'),
  wait(`${firstDinnerName}==='Mushroom barley bowl'`),
  waitPreviewAcceptable(),
  assert(
    `${firstDinnerName}==='Mushroom barley bowl'`,
    'the absolute preview week remains loaded, editable, and acceptable after rollover',
  ),
  click('Accept and save menu'),
  text('Weekly Menu saved.'),
  assert(
    `${fixture}.saveRequests.length===1 && JSON.stringify(${fixture}.saveRequests[0].payload).includes(${fixture}.targetWeekStart) && JSON.stringify(${fixture}.saveRequests[0].payload).includes('saved-dinner-alternative')`,
    'acceptance persists the rolled-over preview week and edited dinner slot',
  ),
])

await scenario('editing a Sunday preview after Monday preserves its absolute target week', [
  open('preview-rollover'),
  wait(`${shell}.innerText.includes('Saved dinner')`),
  click('Regenerate menu'),
  click('Confirm schedule and generate'),
  wait(`${preview} !== null`),
  evaluate(`${fixture}.advanceClock(2 * 60 * 1000)`),
  assert(`new Date().getDay()===1`, 'the preview is now past the Sunday-to-Monday rollover'),
  click('Edit target schedule'),
  text("Review next week’s schedule"),
  assert(
    `${dialog} && ${dialog}.querySelectorAll('.panel-day-card').length===7 && ${saveCount}===0`,
    'editing the preview still requires explicit confirmation and never saves',
  ),
  click('Confirm schedule and generate'),
  text('The Calendar Week changed.'),
  assert(`${fixture}.generationRequests[1].weekStart===${fixture}.targetWeekStart && ${preview}!==null && ${saveCount}===0`, 'stale regeneration requests the original absolute week and retains its saveable preview'),
  waitPreviewAcceptable(),
  click('Accept and save menu'),
  text('Weekly Menu saved.'),
])

await scenario('provider completion after Monday returns stale-week instead of preview success', [
  open('provider-rollover'),
  wait(`${shell}.innerText.includes('Saved dinner')`),
  click('Regenerate menu'),
  text("Review next week’s schedule"),
  evaluate(`${fixture}.holdGeneration=true`),
  click('Confirm schedule and generate'),
  wait(`${fixture}.pendingGeneration && ${fixture}.providerStarted`),
  assert(
    `${fixture}.generationRequests.length===1 && ${fixture}.generationRequests[0].weekStart===${fixture}.targetWeekStart`,
    'the generation request starts against the Sunday-derived next week',
  ),
  evaluate(`(() => { ${fixture}.holdGeneration=false; ${fixture}.releaseGeneration(); return true })()`),
  text('The Calendar Week changed.'),
  assert(
    `${fixture}.mockProviderCompleted && new Date().getDay()===1 && ${preview}===null && ${saveCount}===0`,
    'mock provider work completes on Monday and the post-provider stale check blocks a preview',
  ),
])

await scenario('a week rollover returns an explicit reconfirmation target', [
  open('stale'),
  wait(`${shell}.innerText.includes('Saved dinner')`),
  click('Regenerate menu'),
  click('Confirm schedule and generate'),
  text('The Calendar Week changed.'),
  assert(`${preview}===null && ${saveCount}===0 && ${generationCount}===1`, 'stale target is rejected without preview or save'),
  wait(`document.querySelector('[role="alert"] button') && !document.querySelector('[role="alert"] button').disabled`),
  click('Review schedule and retry'),
  text("Review next week’s schedule"),
  assert(
    `${fixture}.reads.some(read=>read.kind==='load' && read.weekStart===${fixture}.expectedAfterRollover)`,
    'reconfirmation reloads the server-derived next Calendar Week schedule',
  ),
  click('Confirm schedule and generate'),
  wait(`${preview} !== null && ${generationCount}===2`),
  assert(
    `JSON.stringify(${fixture}.generationRequests[1].payload).includes(${fixture}.expectedAfterRollover) && ${saveCount}===0`,
    'freshly confirmed rollover target generates a preview only',
  ),
])

await scenario('failed acceptance keeps the preview and saved target menu retryable', [
  open('target-saved'),
  wait(`${shell}.innerText.includes('Saved dinner')`),
  click('Regenerate menu'),
  click('Confirm schedule and generate'),
  wait(`${preview} !== null`),
  waitPreviewAcceptable(),
  evaluate(`${fixture}.failSave=true`),
  click('Accept and save menu'),
  text('Could not confirm the preview was saved.'),
  assert(`${preview} !== null && ${saveCount}===1`, 'failed acceptance leaves the replacement preview in place'),
  assert(
    `${preview}.innerText.includes('The save result is unconfirmed, so your saved menu may have changed. Reload to check before retrying.') && !${preview}.innerText.includes('Your saved menu has not changed.')`,
    'preview communicates that the save may have changed the saved menu and requires reload before retrying',
  ),
  click('Discard preview'),
  text('The save result is unconfirmed. Your saved menu may have changed. Reload to check before discarding this preview.'),
  click('Keep preview'),
  evaluate(`${fixture}.failSave=false`),
  click('Retry saving menu'),
  text('Weekly Menu saved.'),
  assert(`${preview}===null && ${saveCount}===2`, 'acceptance retry persists only after success'),
])

await scenario('empty catalog shows the recipes-needed notice and never generates', [
  open('empty-catalog'),
  wait(`${shell}.innerText.includes('Saved dinner')`),
  evaluate(`window.__noticeOpener = [...document.querySelectorAll('button')].find(button => button.textContent.trim()==='Regenerate menu')`),
  click('Regenerate menu'),
  text('Add recipes first'),
  assert(
    `${noticeDialog} && !${dialog} && ${generationCount}===0 && ${saveCount}===0`,
    'zero recipes show the notice instead of the schedule dialog and record no generation request',
  ),
  click('Close'),
  assert(`!${noticeDialog} && document.activeElement===window.__noticeOpener`, 'closing the notice returns focus to the opener'),
  click('Regenerate menu'),
  text('Add recipes first'),
  click('Add recipes'),
  wait(`document.querySelector('#preferences-recipes-tab[aria-selected="true"]') !== null`),
  assert(`!${noticeDialog} && !${dialog} && ${generationCount}===0`, 'Add recipes opens Preferences on the recipes section'),
])

await scenario('partial catalog blocks only the missing type, per confirmed schedule', [
  open('partial-catalog'),
  wait(`${shell}.innerText.includes('Saved dinner')`),
  click('Regenerate menu'),
  text("Review next week’s schedule"),
  click('Confirm schedule and generate'),
  wait(`${dialog}.querySelector('[role="alert"]') !== null`),
  assert(
    `${dialog}.querySelector('[role="alert"]').innerText.includes('dinner recipes') && !${dialog}.querySelector('[role="alert"]').innerText.includes('lunch recipes') && ${generationCount}===0 && ${skeleton}===null`,
    'all-home schedule keeps the dialog open with an alert naming only dinner and records no generation request',
  ),
  ...[1, 2, 3, 4, 5, 6, 7].flatMap((n) => [
    ['click', `${dialogSelector} .panel-day-card:nth-child(${n}) button[aria-pressed]:nth-child(2)`],
    ['click', `${dialogSelector} .panel-day-card:nth-child(${n}) [role="radio"]:nth-child(1)`],
  ]),
  assert(`!${dialog}.querySelector('[role="alert"]')`, 'editing the schedule clears the alert'),
  click('Confirm schedule and generate'),
  wait(`${preview} !== null`),
  assert(
    `${generationCount}===1 && Object.values(${fixture}.generationRequests[0].schedule).every(day => day.scope==='lunch') && ${saveCount}===0`,
    'with every dinner eaten out the same catalog generates one request',
  ),
])

await scenario('partial catalog alert offers Add recipes', [
  open('partial-catalog'),
  wait(`${shell}.innerText.includes('Saved dinner')`),
  click('Regenerate menu'),
  click('Confirm schedule and generate'),
  wait(`${dialog}.querySelector('[role="alert"]') !== null`),
  click('Add recipes'),
  wait(`document.querySelector('#preferences-recipes-tab[aria-selected="true"]') !== null`),
  assert(`!${dialog} && ${generationCount}===0`, 'inline Add recipes closes the dialog and opens the recipes section'),
])

await scenario('confirming closes the dialog and shows a target-week skeleton until the preview replaces it', [
  open('ready'),
  wait(`${shell}.innerText.includes('Saved dinner')`),
  click('Regenerate menu'),
  text("Review next week’s schedule"),
  evaluate(`${fixture}.holdGeneration=true`),
  click('Confirm schedule and generate'),
  wait(`${fixture}.pendingGeneration`),
  assert(`!${dialog} && ${skeleton} !== null`, 'dialog is closed and the skeleton is visible while generation is held'),
  assert(
    `${skeleton}.getAttribute('role')==='status' && ${skeleton}.getAttribute('aria-live')==='polite' && ${skeleton}.getAttribute('aria-busy')==='true' && ${skeleton}.innerText.includes('Building next week’s menu…') && ${skeleton}.querySelectorAll('.day-card').length===7 && document.querySelectorAll('.planner-ai-skeleton').length===1`,
    'skeleton is one polite busy status region with the label and seven day cards',
  ),
  assert(
    `![...${shell}.querySelectorAll('button')].some(button => /Accept|Discard|Edit target/.test(button.textContent)) && ${preview}===null && !${shell}.querySelector('.planner-current-week-label') && ${shell}.querySelector('button[aria-label="Next week"]').disabled`,
    'no preview actions are reachable and the planner shows the target (next) week',
  ),
  evaluate(`${fixture}.holdGeneration=false; ${fixture}.releaseGeneration()`),
  wait(`${shell}.querySelector('.planner-ai-preview-actions') !== null`),
  assert(`${skeleton}===null && ${preview}.querySelectorAll('.day-card').length===7 && ${generationCount}===1 && ${saveCount}===0`, 'the skeleton is replaced by the editable preview'),
])

await scenario('skeleton is replaced by the existing error and Retry on failure', [
  open('ready'),
  wait(`${shell}.innerText.includes('Saved dinner')`),
  click('Regenerate menu'),
  text("Review next week’s schedule"),
  evaluate(`${fixture}.holdGeneration=true; ${fixture}.failGeneration=true`),
  click('Confirm schedule and generate'),
  wait(`${fixture}.pendingGeneration && ${skeleton} !== null`),
  evaluate(`${fixture}.holdGeneration=false; ${fixture}.releaseGeneration()`),
  text('Could not generate next week’s menu'),
  assert(
    `${skeleton}===null && ${preview}===null && !${dialog} && [...document.querySelectorAll('button')].some(button => button.textContent.trim()==='Retry generation') && ${saveCount}===0`,
    'failure removes the skeleton and leaves error feedback with Retry',
  ),
])

await scenario('regenerating from an edited preview shows the skeleton, not the stale preview', [
  open('ready'),
  wait(`${shell}.innerText.includes('Saved dinner')`),
  click('Regenerate menu'),
  click('Confirm schedule and generate'),
  wait(`${preview} !== null`),
  click('Edit target schedule'),
  text("Review next week’s schedule"),
  evaluate(`[...${dialog}.querySelector('.panel-day-card').querySelectorAll('button[aria-pressed]')].find(pill => pill.textContent.includes('Office')).click(); ${fixture}.holdGeneration=true`),
  click('Confirm schedule and generate'),
  wait(`${fixture}.pendingGeneration`),
  assert(
    `!${dialog} && ${skeleton} !== null && !${shell}.querySelector('.planner-ai-preview-menu') && ![...${shell}.querySelectorAll('button')].some(button => /Accept|Discard|Edit target/.test(button.textContent))`,
    'edited-schedule regeneration hides the stale preview behind the skeleton',
  ),
  evaluate(`${fixture}.holdGeneration=false; ${fixture}.releaseGeneration()`),
  wait(`${shell}.querySelector('.planner-ai-preview-menu') !== null`),
  assert(`${skeleton}===null && ${generationCount}===2`, 'the regenerated preview replaces the skeleton'),
])

await scenario('schedule load failure and Cancel never show a skeleton', [
  open('ready'),
  wait(`${shell}.innerText.includes('Saved dinner')`),
  click('Regenerate menu'),
  text("Review next week’s schedule"),
  assert(`${skeleton}===null`, 'no skeleton while the schedule dialog is open'),
  click('Cancel'),
  assert(`${skeleton}===null && !${dialog} && ${generationCount}===0`, 'Cancel leaves no skeleton and no request'),
])

await scenario('AI schedule and preview feedback are localized in Spanish', [
  open('ready', '/es'),
  wait(`${shell}.innerText.includes('Saved dinner')`),
  click('Regenerar menú'),
  text('Revisa la agenda de la próxima semana'),
  click('Confirmar agenda y generar'),
  wait(`${preview} !== null`),
  assert(
    `${preview}.innerText.includes('Vista previa del Menú Semanal con IA') && ${saveCount}===0`,
    'Spanish schedule confirmation produces an unsaved localized preview',
  ),
  assert(`${generateAnotherButton} !== null && ${generateAnotherButton}.textContent.includes('Generar otra')`, 'the Generar otra button is localized'),
  click('Descartar vista previa'),
  text('¿Descartar esta vista previa generada?'),
  click('Descartar la vista previa generada'),
  assert(`${preview}===null && ${saveCount}===0`, 'Spanish discard confirmation keeps saved data untouched'),
])

await scenario('URL mock error is serialized on generation and retry', [
  open('ready', '', 'error'),
  wait(`${shell}.innerText.includes('Saved dinner')`),
  click('Regenerate menu'),
  click('Confirm schedule and generate'),
  text('Could not generate next week’s menu'),
  assert(`${generationCount}===1 && ${fixture}.generationRequests[0].mockScenario==='error' && ${saveCount}===0`, 'decoded generation request carries URL-selected error scenario'),
  wait(`document.querySelector('[role="alert"] button') && !document.querySelector('[role="alert"] button').disabled`),
  click('Retry generation'),
  click('Confirm schedule and generate'),
  text('Could not generate next week’s menu'),
  assert(`${generationCount}===2 && ${fixture}.generationRequests[1].mockScenario==='error' && ${saveCount}===0`, 'retry serializes the same URL-selected error scenario'),
])

await scenario('invalid URL mock value is omitted from generation', [
  open('ready', '', 'nope'),
  wait(`${shell}.innerText.includes('Saved dinner')`),
  click('Regenerate menu'),
  click('Confirm schedule and generate'),
  wait(`${preview} !== null`),
  assert(`${generationCount}===1 && !JSON.stringify(${fixture}.generationRequests[0].payload).includes('mockScenario') && ${saveCount}===0`, 'invalid mock URL does not crash or send mockScenario'),
])

await scenario('guest URL mock never calls generation', [
  open('guest', '', 'error'),
  wait(`${fixture}.userId===null`),
  click('Generate menu'),
  wait(`document.querySelector('.planner-day-grid') !== null`),
  assert(`${generationCount}===0 && ${saveCount}===0`, 'guest ignores URL mock and keeps generation local'),
])

await scenario('guest generation remains local and never calls the AI server function', [
  open('guest'),
  wait(`${fixture}.userId===null`),
  click('Generate menu'),
  wait(`document.querySelector('.planner-day-grid') !== null`),
  assert(`${generationCount}===0 && ${saveCount}===0`, 'guest planner retains its local flow and makes no AI request'),
])

const shot = (name) => ['screenshot', `${typeof process === 'undefined' ? '.' : process.cwd()}/e2e/artifacts/${name}`]
const generateAnotherDialog = `document.querySelector('dialog[aria-labelledby="ai-generate-another-title"]')`
const lastRequest = `${fixture}.generationRequests[${fixture}.generationRequests.length-1]`
const generateFromReady = [
  wait(`${shell}.innerText.includes('Saved dinner')`),
  click('Regenerate menu'),
  click('Confirm schedule and generate'),
  wait(`${preview} !== null`),
  waitPreviewAcceptable(),
]

await scenario('replace note is absent when the target week is empty (dialog and banner)', [
  open('ready'),
  wait(`${shell}.innerText.includes('Saved dinner')`),
  click('Regenerate menu'),
  text("Review next week’s schedule"),
  assert(`!${dialog}.innerText.includes('already has a menu')`, 'no replace note in the dialog for an empty week'),
  click('Confirm schedule and generate'),
  wait(`${preview} !== null`),
  assert(`!${preview}.innerText.includes('replaces the menu already saved')`, 'no replace note in the banner for an empty week'),
])

await scenario('replace note shows in dialog and banner for a saved target week and survives Edit schedule', [
  open('target-saved'),
  wait(`${shell}.innerText.includes('Saved dinner')`),
  click('Regenerate menu'),
  text("Review next week’s schedule"),
  assert(
    `${dialog}.innerText.includes('Next week already has a menu. Accepting the new proposal will replace all of it.') && ${dialog}.querySelector('.planner-ai-replace-note') && !${dialog}.querySelector('.planner-ai-replace-note').closest('[role="alert"]') && ${dialog}.querySelector('.planner-ai-replace-note').compareDocumentPosition(${dialog}.querySelector('footer')) & Node.DOCUMENT_POSITION_FOLLOWING`,
    'dialog shows a non-alert replace note above the footer',
  ),
  click('Confirm schedule and generate'),
  wait(`${preview} !== null`),
  waitPreviewAcceptable(),
  assert(`${preview}.querySelector('.planner-ai-preview-banner').innerText.includes('Accepting replaces the menu already saved for this week.')`, 'banner shows the replace note'),
  shot('ai-preview-actions-banner.png'),
  click('Edit target schedule'),
  text("Review next week’s schedule"),
  assert(`${dialog}.innerText.includes('Next week already has a menu')`, 'note still shows after the Edit schedule round trip'),
  click('Cancel'),
  wait(`${preview} !== null`),
  assert(`${preview}.innerText.includes('replaces the menu already saved')`, 'note survives Cancel (restored preview)'),
  assert(`${generateAnotherButton} !== null && !${generateAnotherButton}.disabled`, 'Generate another works after a restored preview'),
])

await scenario('Generate another without edits sends one request with previousMenu and shows the skeleton', [
  open('ready'),
  ...generateFromReady,
  assert(`${generationCount}===1 && ${fixture}.generationRequests[0].previousMenu===undefined && ${fixture}.generationRequests[0].variant===0`, 'the confirm path sends variant 0 and no previousMenu'),
  evaluate(`${fixture}.holdGeneration=true; ${generateAnotherButton}.click()`),
  wait(`${fixture}.pendingGeneration`),
  assert(`!${generateAnotherDialog} && ${skeleton} !== null && ${preview}===null && ${generationCount}===2`, 'no confirmation without manual edits; skeleton replaces the preview while held'),
  assert(
    `${lastRequest}.variant===1 && ${lastRequest}.previousMenu.weekStart===${fixture}.targetWeekStart && ${lastRequest}.previousMenu.days.Monday.dinnerRecipeId==='saved-dinner' && ${lastRequest}.previousMenu.days.Monday.lunchRecipeId==='saved-lunch' && ${lastRequest}.weekStart===${fixture}.targetWeekStart`,
    'the request carries the shown proposal as previousMenu for the same week',
  ),
  evaluate(`${fixture}.holdGeneration=false; ${fixture}.releaseGeneration()`),
  wait(`${preview} !== null`),
  waitPreviewAcceptable(),
  assert(
    `${skeleton}===null && ${generationCount}===2 && ${saveCount}===0 && ${firstDinnerName}==='Mushroom barley bowl'`,
    'the new proposal replaces the skeleton and differs; nothing saved',
  ),
])

await scenario('Generate another with a manual edit confirms first; Cancel sends nothing, Confirm sends one request', [
  open('ready'),
  ...generateFromReady,
  ...swapDinnerInPage('Mushroom barley bowl'),
  evaluate(`${generateAnotherButton}.click()`),
  wait(`${generateAnotherDialog} !== null`),
  assert(`${generateAnotherDialog}.innerText.includes('Generate another?') && ${generateAnotherDialog}.innerText.includes('Your manual changes to this proposal will be lost.') && ${generateAnotherDialog}.open && ${generateAnotherDialog}.contains(document.activeElement)`, 'a confirmation dialog warns that manual changes will be lost'),
  shot('ai-preview-actions-confirm.png'),
  ['press', 'Escape'],
  assert(`!${generateAnotherDialog} && ${generationCount}===1 && ${firstDinnerName}==='Mushroom barley bowl' && document.activeElement===${generateAnotherButton}`, 'Escape/Cancel sends nothing, keeps the edit and returns focus to the button'),
  evaluate(`${generateAnotherButton}.click()`),
  wait(`${generateAnotherDialog} !== null`),
  evaluate(`[...${generateAnotherDialog}.querySelectorAll('button')].find(button => button.textContent.trim()==='Cancel').click()`),
  assert(`!${generateAnotherDialog} && ${generationCount}===1`, 'the Cancel button sends nothing'),
  evaluate(`${generateAnotherButton}.click()`),
  wait(`${generateAnotherDialog} !== null`),
  evaluate(`[...${generateAnotherDialog}.querySelectorAll('button')].find(button => button.textContent.trim()==='Generate another').click()`),
  wait(`${generationCount}===2 && ${preview} !== null`),
  assert(`${lastRequest}.previousMenu.days.Monday.dinnerRecipeId==='saved-dinner-alternative' && ${saveCount}===0`, 'Confirm sends exactly one request carrying the edited proposal as previousMenu'),
])

await scenario('reverting a manual edit means no confirmation; double click sends one request', [
  open('ready'),
  ...generateFromReady,
  ...swapDinnerInPage('Mushroom barley bowl'),
  ...swapDinnerInPage('Roasted vegetable bowl'),
  evaluate(`${fixture}.holdGeneration=true; const button=${generateAnotherButton}; button.click(); button.click()`),
  wait(`${fixture}.pendingGeneration`),
  assert(`!${generateAnotherDialog} && ${generationCount}===2`, 'a reverted edit regenerates directly and a double click sends one request'),
  evaluate(`${fixture}.holdGeneration=false; ${fixture}.releaseGeneration()`),
  wait(`${preview} !== null`),
  assert(`${generationCount}===2`, 'still exactly one extra request after completion'),
])

await scenario('failed Generate another keeps the previous edited proposal and Accept still saves it', [
  open('ready'),
  ...generateFromReady,
  ...swapDinnerInPage('Mushroom barley bowl'),
  evaluate(`${fixture}.failGeneration=true; ${generateAnotherButton}.click()`),
  wait(`${generateAnotherDialog} !== null`),
  evaluate(`[...${generateAnotherDialog}.querySelectorAll('button')].find(button => button.textContent.trim()==='Generate another').click()`),
  text('Could not generate next week’s menu'),
  assert(
    `${skeleton}===null && ${preview} !== null && ${firstDinnerName}==='Mushroom barley bowl' && ${saveCount}===0 && ${generationCount}===2`,
    'the previous proposal with its manual edit stays visible with the error; nothing saved',
  ),
  evaluate(`${fixture}.failGeneration=false`),
  waitPreviewAcceptable(),
  click('Accept and save menu'),
  text('Weekly Menu saved.'),
  assert(`${saveCount}===1 && JSON.stringify(${fixture}.saveRequests[0].payload).includes('saved-dinner-alternative')`, 'Accept saves the previous proposal'),
])

for (const reason of ['generate', 'in-progress']) {
  await scenario(`Retry after ${reason} preserves the edited proposal and confirmed schedule`, [
    open('target-saved'),
    ...generateFromReady,
    wait(`${preview}.contains(document.activeElement)`),
    assert(`document.activeElement.getAttribute('role')==='heading'`, 'confirmation settles focus on the preview heading'),
    ...swapDinnerInPage('Mushroom barley bowl'),
    evaluate(`${fixture}.failGeneration=${reason === 'generate'}; ${fixture}.generationRejection=${JSON.stringify(reason === 'in-progress' ? reason : null)}; ${generateAnotherButton}.click()`),
    wait(`${generateAnotherDialog} !== null`),
    evaluate(`[...${generateAnotherDialog}.querySelectorAll('button')].find(button => button.textContent.trim()==='Generate another').click()`),
    wait(`${shell}.querySelector('[role="alert"]') !== null && ${preview} !== null`),
    waitPreviewAcceptable(),
    assert(`!${generateAnotherButton}.disabled`, 'Generate another is available after a retryable failure'),
    click('Retry generation'),
    wait(`${generationCount}===3 && ${preview} !== null && ${shell}.querySelector('[role="alert"]') !== null`),
    assert(`!${dialog} && ${firstDinnerName}==='Mushroom barley bowl'`, 'Retry never opens a fresh schedule flow and another failure keeps the manual edit'),
    ['press', 'Escape'],
    assert(`${preview} !== null && ${saveCount}===0 && ${firstDinnerName}==='Mushroom barley bowl'`, 'Escape cannot silently discard the retained proposal'),
    evaluate(`${fixture}.failGeneration=false; ${fixture}.generationRejection=null`),
    click('Retry generation'),
    wait(`${generationCount}===4 && ${preview} !== null && !${shell}.querySelector('[role="alert"]')`),
    assert(`JSON.stringify(${fixture}.generationRequests.map(request => request.variant))==='[0,1,1,1]'`, 'failed generation and repeated Retry do not consume a variant'),
    wait(`${preview}.contains(document.activeElement)`),
    assert(`document.activeElement.getAttribute('role')==='heading' && ${lastRequest}.previousMenu.days.Monday.dinnerRecipeId==='saved-dinner-alternative' && JSON.stringify(${lastRequest}.schedule)===JSON.stringify(${fixture}.generationRequests[0].schedule) && ${lastRequest}.schedule.Monday.context==='office' && ${lastRequest}.schedule.Monday.scope==='dinner' && ${lastRequest}.schedule.Tuesday.context==='eatOut' && ${lastRequest}.schedule.Tuesday.scope==='lunch' && ${saveCount}===0`, 'retry sends the edited proposal with all original day contexts/scopes and focuses the settled preview'),
  ])
}

await scenario('rate-limited Generate another keeps the proposal; retry after a failed first generation has no previousMenu', [
  open('ready'),
  wait(`${shell}.innerText.includes('Saved dinner')`),
  evaluate(`${fixture}.failGeneration=true`),
  click('Regenerate menu'),
  click('Confirm schedule and generate'),
  text('Could not generate next week’s menu'),
  evaluate(`${fixture}.failGeneration=false`),
  wait(`document.querySelector('[role="alert"] button') && !document.querySelector('[role="alert"] button').disabled`),
  click('Retry generation'),
  click('Confirm schedule and generate'),
  wait(`${preview} !== null`),
  waitPreviewAcceptable(),
  assert(`${generationCount}===2 && ${fixture}.generationRequests.every(request => request.previousMenu===undefined && request.variant===0)`, 'confirm and failed-first-generation retry send variant 0 and no previousMenu'),
  evaluate(`${fixture}.generationRejection='rate-limited'; ${generateAnotherButton}.click()`),
  wait(`${shell}.querySelector('[role="alert"]') !== null`),
  assert(`${preview} !== null && ${saveCount}===0 && ${generationCount}===3 && ${generateAnotherButton}.disabled`, 'rate-limited regenerate keeps the proposal; the action is disabled until a settled preview'),
])

await scenario('Generate another after Monday targets the preview week and a stale answer keeps the proposal', [
  open('preview-rollover'),
  ...generateFromReady,
  evaluate(`${fixture}.advanceClock(2 * 60 * 1000)`),
  assert(`new Date().getDay()===1`, 'the browser crossed into Monday with the preview open'),
  evaluate(`${generateAnotherButton}.click()`),
  text('The Calendar Week changed.'),
  assert(
    `${lastRequest}.weekStart===${fixture}.targetWeekStart && ${lastRequest}.previousMenu.weekStart===${fixture}.targetWeekStart && ${preview} !== null && ${saveCount}===0`,
    'regenerate targets the pinned preview week; the stale answer keeps the saveable proposal',
  ),
])

await scenario('Generate another is disabled while the preview is being saved', [
  open('ready'),
  ...generateFromReady,
  evaluate(`${fixture}.holdSave=true`),
  click('Accept and save menu'),
  wait(`${fixture}.pendingSave`),
  assert(`${generateAnotherButton}.disabled && ${generationCount}===1`, 'the button is disabled during acceptance'),
  evaluate(`${generateAnotherButton}.click(); ${fixture}.holdSave=false; ${fixture}.releaseSave()`),
  text('Weekly Menu saved.'),
  assert(`${generationCount}===1`, 'no generation was sent while saving'),
])

// Swap menu rows render inside the slot (a closed popover), so they can be read without opening it.
const slotOptions = (slot) => `[...${preview}.querySelectorAll(${JSON.stringify(`.delay-1 .meal-slot:${slot} [role="menuitemradio"]`)})]`
const dinnerOptions = `${slotOptions('last-child')}.map(option => option.textContent)`

await scenario('preview alternatives are alphabetical per locale, with No recipe last and the selection kept', [
  open('sorted-catalog'),
  ...generateFromReady,
  assert(
    `JSON.stringify(${dinnerOptions})===JSON.stringify(['Apple stew 2','Apple stew 10','Épinards crème','Mushroom barley bowl','Roasted vegetable bowl','Zucchini bake','No recipe'])`,
    'dinner alternatives are alphabetical (accent-insensitive, numeric) with No recipe last',
  ),
  ['screenshot', `${process.cwd()}/e2e/artifacts/ai-sorted-alternatives.png`],
  assert(
    `${firstDinnerName}==='Roasted vegetable bowl' && ${slotOptions('last-child')}.find(option => option.getAttribute('aria-checked')==='true').textContent==='Roasted vegetable bowl'`,
    'the generated recipe stays selected after sorting',
  ),
  assert(
    `JSON.stringify(${slotOptions('first-child')}.map(option => option.textContent))===JSON.stringify(['Crispy lentil salad','Lemon chickpea pasta','No recipe'])`,
    'lunch alternatives are alphabetical too',
  ),
])

await scenario('Spanish selectors use the Spanish collation', [
  open('sorted-catalog', '/es'),
  wait(`${shell}.innerText.includes('Saved dinner')`),
  click('Regenerar menú'),
  text('Revisa la agenda de la próxima semana'),
  click('Confirmar agenda y generar'),
  wait(`${preview} !== null`),
  assert(
    `(() => { const names=${slotOptions('last-child')}.slice(0, -1).map(option => option.textContent); const expected=[...names].sort(new Intl.Collator('es',{sensitivity:'base',numeric:true}).compare); return JSON.stringify(names)===JSON.stringify(expected) && names.indexOf('Épinards crème') < names.indexOf('Mushroom barley bowl') })()`,
    'Spanish dinner options follow the es collator',
  ),
])

const tour = `document.querySelector('.planner-tour')`
const tourKey = 'remi:ai-tour:v1:ai-menu-test-user'
const tourOpen = (mode = 'first') => open(`ready&tour=${mode}`)
const tourStart = [wait(`${shell}.innerText.includes('Saved dinner')`), click('Regenerate menu'), text('Confirm your week’s schedule')]
const tourReset = evaluate(`localStorage.removeItem('${tourKey}'); localStorage.removeItem('remi:ai-tour:v1:ai-menu-second-user')`)

await scenario('first-run tour follows generation through Done without blocking controls', [
  tourReset,
  tourOpen(),
  ...tourStart,
  assert(`${tour}?.textContent.includes('Step 1 of 3') && !${tour}.contains(document.activeElement) && ${generationCount}===0`, 'step 1 is a named note and does not take initial dialog focus'),
  assert(`${tour}.getAttribute('role')==='note' && ${tour}.getAttribute('aria-labelledby') && !${tour}.closest('[aria-live]') && document.querySelectorAll('.planner-tour').length===1`, 'one accessible note without a live region'),
  click('Next'),
  assert(`!${tour} && ${dialog}.open && !${dialog}.querySelector('fieldset').disabled && !${confirmScheduleButton}.disabled`, 'Next leaves schedule controls usable and step 2 waits for a preview'),
  evaluate(`${fixture}.holdGeneration=true`),
  click('Confirm schedule and generate'),
  wait(`${fixture}.pendingGeneration`),
  assert(`!${tour} && !${preview}`, 'pending generation has no premature step 2'),
  evaluate(`${fixture}.releaseGeneration()`),
  text('Review and tweak'),
  assert(`${tour}?.textContent.includes('Step 2 of 3') && ${tour}.closest('.planner-ai-preview-banner') && !${tour}.contains(document.activeElement) && !${tour}.closest('[aria-live]')`, 'step 2 accompanies the preview without moving focus or duplicate announcements'),
  waitPreviewAcceptable(),
  ...swapDinnerInPage('Mushroom barley bowl'),
  click('Next'),
  text('Accept when you like it'),
  assert(`${tour}?.textContent.includes('Step 3 of 3') && ${tour}.nextElementSibling.textContent.includes('Accept and save menu') && !${tour}.nextElementSibling.disabled`, 'step 3 is adjacent to usable Accept'),
  shot('ai-first-run-tour-step-3.png'),
  click('Done'),
  assert(`!${tour} && localStorage.getItem('${tourKey}')==='done' && ${saveCount}===0`, 'Done persists completion without saving a menu'),
  click('Accept and save menu'),
  text('Weekly Menu saved.'),
  assert(`${saveCount}===1`, 'tour leaves acceptance usable'),
  ['reload'],
  wait(`${shell}.innerText.includes('Saved dinner')`),
  click('Regenerate menu'),
  text('Review next week’s schedule'),
  assert(`!${tour}`, 'Done completion survives reload'),
])

await scenario('Skip at step 1 persists completion across reload', [
  tourReset, tourOpen(), ...tourStart,
  click('Skip tour'),
  assert(`!${tour} && localStorage.getItem('${tourKey}')==='done' && ${dialog}.open`, 'Skip ends the tour without closing the schedule'),
  click('Cancel'), ['reload'],
  wait(`${shell}.innerText.includes('Saved dinner')`), click('Regenerate menu'), text('Review next week’s schedule'),
  assert(`!${tour}`, 'Skip completion survives reload'),
])

await scenario('a second account has its own first-run tour', [
  tourOpen('second'), ...tourStart,
  assert(`localStorage.getItem('${tourKey}')==='done' && !localStorage.getItem('remi:ai-tour:v1:ai-menu-second-user') && ${tour}`, 'first account completion does not complete the second account'),
  click('Skip tour'),
])

await scenario('cancel and discard restart the incomplete tour', [
  tourReset, tourOpen(), ...tourStart, click('Next'), click('Cancel'),
  click('Regenerate menu'), text('Confirm your week’s schedule'),
  assert(`!localStorage.getItem('${tourKey}') && ${tour}.textContent.includes('Step 1 of 3')`, 'cancel after Next restarts at step 1'),
  click('Confirm schedule and generate'), text('Review and tweak'),
  click('Next'), text('Accept when you like it'),
  click('Discard preview'), click('Discard generated preview'),
  wait(`!${preview}`), click('Generate menu'), text('Confirm your week’s schedule'),
  assert(`!localStorage.getItem('${tourKey}') && ${tour}.textContent.includes('Step 1 of 3')`, 'discard after step 3 restarts at step 1'),
])

await scenario('reload midway restarts at step 1 without completing', [
  tourReset, tourOpen(), ...tourStart, click('Next'),
  click('Confirm schedule and generate'), text('Review and tweak'), ['reload'],
  ...tourStart,
  assert(`!localStorage.getItem('${tourKey}') && ${tour}.textContent.includes('Step 1 of 3')`, 'reload forgets in-memory progress'),
])

for (const mode of ['blocked', 'write-blocked']) {
  await scenario(`storage ${mode} still allows generation and session completion`, [
    tourReset, tourOpen(mode), ...tourStart,
    click('Skip tour'), click('Confirm schedule and generate'), waitPreviewAcceptable(),
    assert(`!${tour}`, 'failed completion write still ends the tour for the session'),
    click('Accept and save menu'), text('Weekly Menu saved.'),
    click('Regenerate menu'), text('Review next week’s schedule'),
    assert(`!${tour} && ${saveCount}===1`, 'storage failure never breaks generation or acceptance'),
    // Leave the throwing-storage document before resetting the next scenario.
    tourOpen(), wait(`${shell}.innerText.includes('Saved dinner')`),
  ])
}

await scenario('guests never see the first-run tour', [
  open('guest&tour=first'), text('Sign in'),
  assert(`!${tour} && ${generationCount}===0 && ${saveCount}===0`, 'guest has neither tour nor AI requests'),
])

emit({
  suite: 'AI Weekly Menu browser checks',
  verdict: 'PASS',
  evidence: await browser({
    args: ['eval', `({ targetWeekStart: ${fixture}.targetWeekStart, generationRequests: ${generationCount}, saveRequests: ${saveCount}, fixture: ${fixture}.scenario })`],
  }),
})
