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

## How it works

- The "See how it works" link is missing at 1280 and up, shows on narrower
  screens, is untranslated, or does not land on `#how-it-works`.
- The section is missing, sits before the tagline, or has no accessible name.
- The eyebrow, title, intro, a step heading or a step text is missing,
  untranslated, or shows a raw `landing.*` key, in either locale.
- The steps are not one ordered list of three, in the order add, plan, shop,
  each with its own `<h3>` under the section's `<h2>`.
- The visual "1 2 3" circles are read aloud on top of the list numbering.
- A visual is read by screen readers (not `aria-hidden`), or holds something
  focusable: the drawn buttons and checkboxes must not look operable to
  assistive tech.
- On desktop the head does not split in two columns, text and visual are not
  side by side, or step 2 does not put its visual on the left.
- On phone the visual does not come first, the visual heights differ from
  350 / 430 / 380, or step 1 shows more than its two chips.
- Step 2 does not show all seven days: one row on desktop, 4 + 3 on phone.
- A day note's word overflows its white slot (English words are longer, and
  the notes narrow to 72 on phone).
- A note, chip, pill, toast or sticker is cut off by its panel, or two of
  step 2's pill, notes and toast overlap. Only the shopping ticket bleeds off,
  and only at the bottom.
- The section overflows sideways at 390 wide.
- On narrower phones (375, and 320 for reflow) the week stops breaking 4 + 3,
  and the extra row slides under the pill and the toast.
- "See how it works" leaves the section title under the sticky header.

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
The how-it-works checks run again on 375 and 320 wide phones.

Limits: the signed-in state is stubbed in the browser, so the server-rendered
first paint is always the signed-out one. Not covered: real phones, screen
readers, the Paper comparison (done by eye from the screenshots).
