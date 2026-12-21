import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'

// Failure cases: ../PLAN-WEEK-SEGMENTS.md
export default async function scenario({ assert, browser, evaluate, wait, click, open, emit, artifact }) {
  const dir = join(dirname(artifact), 'plan-week-segments')
  await mkdir(dir, { recursive: true })
  const assertions = []
  const check = async (name, run) => {
    await run()
    assertions.push(name)
    emit(name)
  }
  const viewport = async (width, height) => {
    await browser(['set', 'viewport', String(width), String(height)])
    await wait(`window.innerWidth === ${width}`)
  }
  const shot = (name) => browser(['screenshot', join(dir, `${name}.png`)])
  const groups = `Array.from(document.querySelectorAll('dialog.plan-week [role="radiogroup"]'))`
  const pick = (group, place) =>
    evaluate(`Array.from(${groups}[${group}].querySelectorAll('[role="radio"]')).find(b => b.textContent === '${place}').click(); true`)
  // Per track: its width and each segment's width and overflow past the track.
  const segments = () =>
    evaluate(`${groups}.map(track => { const t = track.getBoundingClientRect(); return { track: Math.round(t.width), segments: Array.from(track.children, b => { const s = b.getBoundingClientRect(); return { width: Math.round(s.width), outside: Math.max(0, t.left - s.left, s.right - t.right) } }) } })`)
  const inside = async (minWidth) => {
    const tracks = await segments()
    assert.equal(tracks.length, 14)
    for (const { segments: list } of tracks)
      for (const { width, outside } of list) {
        assert.ok(width >= minWidth, `segment ${width}px < ${minWidth}px`)
        assert.ok(outside < 0.5, `segment ${outside}px outside its track`)
      }
    const lunch = new Set(tracks.filter((_, i) => i % 2 === 0).map((t) => t.track))
    const dinner = new Set(tracks.filter((_, i) => i % 2 === 1).map((t) => t.track))
    assert.equal(lunch.size, 1, 'lunch tracks share a width')
    assert.equal(dinner.size, 1, 'dinner tracks share a width')
  }
  const noSidewaysScroll = (width) =>
    wait(`document.querySelector('dialog.plan-week').scrollWidth <= ${width}`)

  await open(undefined, 'Plan week')
  const origin = await evaluate('location.origin')
  await viewport(390, 844)
  await browser(['open', `${origin}/es/weekly-menu-planner`])
  await wait(`Array.from(document.querySelectorAll('button')).some(b => b.textContent.trim() === 'Planificar semana' && !b.disabled)`)
  await click('Planificar semana')
  await wait(`document.querySelector('dialog.plan-week[open]') !== null`)
  // Every lunch and dinner place, so each selected fill is on screen.
  for (const [group, place] of [[0, 'Oficina'], [1, 'Casa'], [2, 'Fuera'], [3, 'Fuera'], [4, 'Casa'], [6, 'Oficina'], [7, 'Fuera']])
    await pick(group, place)
  await shot('phone-390')

  await check('390: every segment is 44px and inside its track; no sideways scroll', async () => {
    await inside(44)
    await noSidewaysScroll(390)
  })
  await check('a selected Office lunch has its own color, unlike Out', async () => {
    const fill = (group) =>
      evaluate(`getComputedStyle(${groups}[${group}].querySelector('[aria-checked="true"]')).backgroundColor`)
    const office = await fill(0)
    const out = await fill(2)
    const home = await fill(4)
    assert.notEqual(office, out)
    assert.notEqual(office, home)
    assert.notEqual(office, 'rgba(0, 0, 0, 0)')
  })

  await viewport(320, 700)
  await shot('phone-320')
  await check('320: segments stay inside their tracks; no sideways scroll', async () => {
    await inside(36)
    await noSidewaysScroll(320)
  })

  await viewport(1440, 1000)
  await shot('desktop-1440')
  await check('1440: text segments are 90px and inside their tracks', async () => {
    await inside(90)
  })

  await writeFile(join(dir, 'assertions.json'), JSON.stringify({ assertions }, null, 2) + '\n')
}
