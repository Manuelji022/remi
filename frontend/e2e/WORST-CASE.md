# Worst-case data fixture

`worst-case.init.js` answers auth and the planner's read server functions with
synthetic data so a screen can be checked against realistic worst-case values
(long, unbreakable and non-Latin names, float sums, empty and huge lists). It
uses no database, email or real account, and it never ships: it is only ever
loaded as a browser init script.

## Run it

1. From `frontend/`: `pnpm build`, then
   `HOST=127.0.0.1 PORT=3102 BETTER_AUTH_SECRET=local-worst-case-check-not-a-real-secret BETTER_AUTH_URL=http://127.0.0.1:3102 node .output/server/index.mjs`.
2. Launch a fresh agent-browser session with
   `--args --no-sandbox --init-script <absolute path>/frontend/e2e/worst-case.init.js`
   and open `http://127.0.0.1:3102/?data=worst`.
3. The planner route checks the session on the server during a full page
   load, so reach it with a client-side navigation:
   `eval "window.__TSR_ROUTER__.navigate({to: '/weekly-menu-planner', search: {data: 'worst'}})"`
   (or `/es/weekly-menu-planner`, or `/onboarding` with `step: 'recipes'`).

## Datasets

`?data=demo | worst | empty | one | huge`. The bar at the bottom of the page
switches between them and keeps the choice in the URL: it reloads the home
page with the new dataset, then navigates back to the same page client-side. The clock is pinned to
Wednesday 4 November 2026, so the board shows past days, today and upcoming
days. The fixture is read-only: generating or saving a menu fails on purpose.

Server-function ids are those of the current build; refresh them as described
in the comment in `planner-reliability.init.js` when they change.
