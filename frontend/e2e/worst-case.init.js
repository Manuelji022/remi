// Browser-only worst-case data fixture. Load with agent-browser --init-script;
// never import this file into the application. All data is synthetic and local:
// no database, email or real account.
//
// Pick the dataset with `?data=demo|worst|empty|one|huge` (default `demo`). A
// small toggle at the bottom of the page switches it and keeps it in the URL.
;(() => {
  const DATASETS = ['demo', 'worst', 'empty', 'one', 'huge']
  const LABELS = {
    demo: 'Demo data',
    worst: 'Worst case',
    empty: 'Empty',
    one: 'One',
    huge: '300 recipes',
  }
  const RETURN_KEY = 'worst-case:return-to'
  const params = new URLSearchParams(window.location.search)
  const data = DATASETS.includes(params.get('data')) ? params.get('data') : 'demo'

  // Pinned to Wednesday 4 Nov 2026 at noon, so the board shows past days, today
  // and upcoming days at once.
  const NativeDate = window.Date
  const clockOffset = new NativeDate(2026, 10, 4, 12).getTime() - NativeDate.now()
  window.Date = class extends NativeDate {
    constructor(...args) {
      if (args.length) super(...args)
      else super(NativeDate.now() + clockOffset)
    }
    static now() {
      return NativeDate.now() + clockOffset
    }
  }

  const days = [
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday',
    'Sunday',
  ]
  const recipe = (id, name, slots, ingredients) => ({
    id,
    name,
    slots,
    ingredients: ingredients.map(([ingredient, quantity, unit], position) => ({
      id: `${id}-${position}`,
      name: ingredient,
      quantity,
      unit,
      position,
    })),
  })

  const demo = {
    user: { name: 'Jane Doe', email: 'jane@example.com' },
    recipes: [
      recipe('lentils', 'Lentil soup', ['lunch'], [
        ['Lentils', 250, 'g'],
        ['Carrot', 2, 'unit'],
      ]),
      recipe('pasta', 'Pasta pesto', ['dinner'], [
        ['Pasta', 400, 'g'],
        ['Pesto', 1, 'pack'],
      ]),
      recipe('salad', 'Greek salad', ['lunch', 'dinner'], [
        ['Tomato', 3, 'unit'],
        ['Feta', 200, 'g'],
      ]),
    ],
    plan: [
      ['lentils', 'pasta'],
      ['salad', 'pasta'],
      ['lentils', 'salad', null],
      ['salad', 'pasta'],
      ['lentils', 'pasta', 'office'],
      [null, null, 'eatOut'],
      ['salad', 'pasta'],
    ],
  }

  // Every value is something a real user could type: the backend accepts any
  // non-empty recipe or ingredient name, with no length limit.
  const worst = {
    user: {
      name: 'Aleksandra Wiśniewska-Kowalczyk',
      email: 'bartholomew.fitzgerald@northwind-industries-holdings.example.com',
    },
    recipes: [
      recipe(
        'aubergine',
        'Slow-roasted aubergine with pomegranate molasses, tahini yoghurt, toasted pine nuts and herby bulgur',
        ['lunch', 'dinner'],
        [
          ['Olive oil', 0.1, 'l'],
          ['Aubergine', 2, 'unit'],
          ['Pomegranate molasses (or reduced balsamic if you cannot find it)', 2, 'tbsp'],
        ],
      ),
      recipe('soup', 'Rindfleischsuppeneinlagenvorbereitung', ['lunch'], [
        ['Olive oil', 0.2, 'l'],
        ['Rindfleischsuppeneinlage', 1284, 'g'],
      ]),
      recipe('bun', 'Bún chả Hà Nội', ['dinner'], [
        ['Nước mắm', 3, 'tbsp'],
        ['Rice vermicelli', 1.5, 'kg'],
      ]),
      recipe('ramen', '👩🏽‍🍳 Ramen', ['dinner'], [
        ['Ramen noodles', 1, 'pack'],
        ['Egg', 0.33, 'unit'],
      ]),
      recipe('tofu', '麻婆豆腐', ['lunch'], [['豆腐', 400, 'g']]),
      recipe('egg', 'Egg', ['dinner'], []),
      recipe('script', '<b>Pasta</b> & "beans"', ['lunch'], [
        ['Salt', null, null],
        ['<script>alert(1)</script>', 1, 'tsp'],
      ]),
    ],
    plan: [
      ['aubergine', 'bun'],
      ['soup', 'ramen'],
      ['aubergine', 'aubergine', null],
      ['soup', 'egg'],
      ['tofu', 'aubergine', 'office'],
      ['script', null, null],
      ['tofu', 'bun'],
    ],
  }

  const one = {
    user: { name: 'J', email: 'a@b.test' },
    recipes: [recipe('only', 'Rice', ['lunch', 'dinner'], [['Rice', 1, 'g']])],
    plan: [
      ['only', 'only'],
      ['only', null],
      ['only', 'only', null],
      [null, 'only'],
      ['only', 'only'],
      [null, null, 'eatOut'],
      ['only', 'only'],
    ],
  }

  const huge = {
    user: demo.user,
    recipes: Array.from({ length: 300 }, (_, index) =>
      recipe(
        `bulk-${index}`,
        `Weeknight recipe ${index + 1}`,
        index % 3 === 0 ? ['lunch', 'dinner'] : index % 2 ? ['lunch'] : ['dinner'],
        Array.from({ length: 12 }, (__, ingredient) => [
          `Ingredient ${index}-${ingredient}`,
          ingredient + 1,
          'g',
        ]),
      ),
    ),
    plan: days.map((_, index) => [`bulk-${index * 2}`, `bulk-${index * 2 + 1}`]),
  }

  const empty = { user: demo.user, recipes: [], plan: null }
  const dataset = { demo, worst, empty, one, huge }[data]
  window.worstCase = { data, dataset }

  function week(weekStart) {
    if (!dataset.plan) return { menu: null, recipeNames: {}, hasSavedMenu: false }
    const names = Object.fromEntries(dataset.recipes.map((r) => [r.id, r.name]))
    return {
      menu: {
        weekStart,
        days: Object.fromEntries(
          days.map((day, index) => {
            const [lunch, dinner, context] = dataset.plan[index]
            return [
              day,
              {
                context: context ?? null,
                scope:
                  context === 'eatOut' ? 'none' : context === 'office' ? 'dinner' : 'both',
                lunchRecipeId: context === 'office' ? null : lunch,
                dinnerRecipeId: dinner,
              },
            ]
          }),
        ),
      },
      recipeNames: names,
      hasSavedMenu: true,
    }
  }

  // Built ids. To refresh them, run `pnpm build` from frontend/, search
  // `.output/server` for `name: "<function>"` and copy the adjacent `id`.
  const serverFunctions = {
    authenticatedUser:
      '/_serverFn/cec29a391dbfcafeae4c90dab847bd81fcbf9754e077080779f41ec6a0711216',
  }
  const nativeFetch = window.fetch.bind(window)
  const json = (value) =>
    new Response(JSON.stringify(value), {
      headers: { 'content-type': 'application/json' },
    })

  window.fetch = async (input, init) => {
    const request = new Request(input, init)
    const url = new URL(request.url)
    if (url.origin !== window.location.origin) return nativeFetch(input, init)
    // A harness can set this before the fixture runs to simulate a slow API.
    const delay = Number(window.__worstCaseDelay) || 0
    if (delay && (url.pathname.startsWith('/_serverFn/') || url.pathname.startsWith('/api/auth/'))) {
      await new Promise((resolve) => setTimeout(resolve, delay))
    }
    if (url.pathname === '/api/auth/get-session') {
      return json({
        session: {
          id: 'synthetic-session',
          userId: 'worst-case-user',
          token: 'synthetic-not-a-real-token',
          expiresAt: '2099-01-01T00:00:00.000Z',
        },
        user: {
          id: 'worst-case-user',
          ...dataset.user,
          emailVerified: true,
          createdAt: '2026-01-01T00:00:00.000Z',
          updatedAt: '2026-01-01T00:00:00.000Z',
        },
      })
    }
    if (!url.pathname.startsWith('/_serverFn/')) return nativeFetch(input, init)
    // The route's server-side auth check. The page itself must be opened with a
    // client-side navigation (see WORST-CASE.md): a full load checks the cookie.
    if (url.pathname === serverFunctions.authenticatedUser) {
      return json({ result: { id: 'worst-case-user', name: dataset.user.name } })
    }
    const payload =
      request.method === 'POST' ? await request.text() : decodeURIComponent(url.search)
    const weekStart = /\d{4}-\d{2}-\d{2}/.exec(payload)?.[0]
    if (request.method === 'GET' && !weekStart) return json({ result: dataset.recipes })
    if (request.method === 'GET') return json({ result: week(weekStart) })
    throw new TypeError('The worst-case fixture is read-only')
  }

  // Dev chrome, not part of the design under test.
  function mountToggle() {
    const bar = document.createElement('div')
    bar.setAttribute('data-worst-case-toggle', '')
    bar.style.cssText =
      'position:fixed;inset-block-end:12px;inset-inline-start:50%;translate:-50% 0;z-index:2147483647;display:flex;gap:2px;padding:3px;border-radius:999px;background:#e5e5e5;font:500 12px/1 system-ui,sans-serif;box-shadow:0 1px 3px rgba(0,0,0,.2)'
    for (const key of DATASETS) {
      const button = document.createElement('button')
      button.type = 'button'
      button.textContent = LABELS[key]
      button.style.cssText = `border:0;border-radius:999px;padding:6px 10px;cursor:pointer;color:#111;background:${key === data ? '#fff' : 'transparent'}`
      // A full load of a protected route checks the real session cookie and
      // redirects to login, so reload the public home page with the new
      // dataset and come back with a client-side navigation.
      button.onclick = () => {
        window.sessionStorage.setItem(RETURN_KEY, window.location.pathname)
        window.location.assign(`/?data=${key}`)
      }
      bar.append(button)
    }
    document.body.append(bar)
  }
  // Init scripts run before the body exists.
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountToggle)
  } else mountToggle()

  const returnTo = window.sessionStorage.getItem(RETURN_KEY)
  if (returnTo) {
    window.sessionStorage.removeItem(RETURN_KEY)
    const started = NativeDate.now()
    const timer = window.setInterval(() => {
      const router = window.__TSR_ROUTER__
      if (!router && NativeDate.now() - started < 10_000) return
      window.clearInterval(timer)
      void router?.navigate({ to: returnTo, search: { data } })
    }, 50)
  }
})()
