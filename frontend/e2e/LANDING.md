# Landing page failure checklist

Written before the landing page was implemented. Later landing PRs add their
own section to this list and to `landing.browser.js`.

## Shell and route

- `/` or `/es` still shows the old home page ("Your week, on the menu."), or a
  404, instead of the landing page.
- The page has no `<main id="main">`, so the skip link lands nowhere.
- The page has zero or more than one `<h1>`.
- The `<html lang>` does not match the URL locale.
- The page overflows sideways at 390 wide (rotated notes, the 112px tagline or
  the hero title stick out of the board).

## Header (nav)

- Signed out on the landing page, the header shows the generic "Sign up"
  instead of "Log in" + "Start for free", or shows only one of them on phone.
- "Log in" does not go to `/login`, or "Start for free" does not go to the
  weekly planner.
- Either header button drops the `/es` prefix.
- Signed in, the landing page header still shows the sign-up buttons instead of
  the account menu.
- The landing header change leaks to other pages: the planner gets "Start for
  free" instead of its usual header.

## Hero

- The eyebrow, title, copy, CTA or "Free · no card needed" is missing,
  untranslated, or shows a raw `landing.*` key, in either locale.
- "Plan my week" does not reach `/weekly-menu-planner`, or loses `/es`.
- The decorative day notes are read by screen readers (the cluster is not
  `aria-hidden`), or contain a focusable element.
- A day note is missing at a width that should show it (four on desktop,
  three on phone with Saturday hidden).
- The note titles render in the normal width of Bricolage instead of the
  condensed `wdth 75` axis.
- On phone the CTA is not full width, or the notes sit beside the copy
  instead of under it.

## Tagline

- The verbs are missing or untranslated.
- On desktop the line wraps onto two lines; on phone the words are not
  stacked one per line, or the dots still show.
- The dots are read aloud by screen readers.

## Repeatable browser harness

The fixture (`landing.init.js`) answers `/api/auth/get-session` signed out, or
signed in when the tab's `sessionStorage` holds `landing:signedIn`, so no
database or real account is used. Run from `frontend/` after `pnpm build`. Start a production server (the database URL points nowhere on
purpose):

```sh
HOST=127.0.0.1 PORT=3104 BETTER_AUTH_SECRET=local-landing-not-a-real-secret BETTER_AUTH_URL=http://127.0.0.1:3104 DATABASE_URL=postgres://nobody:nobody@127.0.0.1:1/none node .output/server/index.mjs
```

Then, in a fresh browser session:

```sh
agent-browser --session remi-landing --init-script "$PWD/e2e/landing.init.js" open about:blank
node e2e/harness.runner.js e2e/landing.browser.js remi-landing e2e/artifacts/landing-results.json
agent-browser --session remi-landing close
```

Results: `e2e/artifacts/landing-results.json`; screenshots:
`e2e/artifacts/landing/{desktop,phone}-{en,es}.png`.

Limits: the signed-in state is stubbed in the browser, so the server-rendered
first paint is always the signed-out one. Not covered: real phones, screen
readers, the Paper comparison (done by eye from the screenshots).
