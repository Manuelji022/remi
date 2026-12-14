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

- The landing wordmark is not `remi`.
- The interface language link is missing next to the account controls, still
  appears in the landing footer, or does not switch between `/` and `/es`.
- Signed out on the landing page, the header shows the generic "Sign up"
  instead of "Log in" + "Create account", or shows only one of them on phone.
- "Log in" does not go to `/login`, or "Create account" does not go to
  `/signup`.
- Either header button drops the `/es` prefix.
- Signed in, the landing page header still shows the sign-up buttons instead of
  the account menu.
- The landing header change leaks to other pages: the planner gets "Start for
  free" instead of its usual header.
- The section links (How it works, What you get, Questions) are missing on
  desktop, show on phone where they crowd the two buttons, are untranslated,
  or are not a named `nav` landmark.
- A section link points to an id that does not exist, or drops the current
  locale by navigating away instead of jumping within the page.
- Jumping to a section leaves its heading under the sticky header.
- The section links leak to other pages: the planner header shows them.

## Header: signed-in link to the planner

Written before the link was implemented. The planner side runs in the real
stack (`e2e/real-stack/header-session-state.scenario.js`), because the planner
route checks the session on the server.

- Signed in, the header has no way to reach the weekly planner.
- The link is a `<button>` instead of a link, so it has no `href` and cannot be
  opened in a new tab.
- It points anywhere but `/weekly-menu-planner`, or drops the `/es` prefix.
- Its label is missing, untranslated, or a raw `nav.*` key instead of
  "Weekly menu" / "Menú semanal".
- It shows signed out, or while the session is still pending, then vanishes.
- It sits after the avatar instead of just before it, where signed-out
  visitors find Sign up.
- At 320 wide, the wordmark, language, link and avatar overflow sideways or
  wrap onto a second line, in either language.
- It shows on the planner itself, linking to the page you are already on.
- Clicking it from the landing page does not open the planner signed in.

Layout shift, written before the fix. The server cannot know the session, only
whether the request carries a session cookie:

- With a session cookie, the server-drawn header still reserves the signed-out
  Log in, so the language link jumps left when the link and avatar arrive.
- The pending header draws the link but reserves no avatar, or reserves it
  before the link, so the link moves when the avatar arrives.
- The link drawn while pending drops `/es`, or differs in width from the one
  shown once signed in.
- Without a session cookie, the pending header reserves the signed-in shape,
  so signed-out visitors see a planner link flash, or the Log in shifts.
- The planner itself reserves the link too (it never shows it there).
- The hint is read on every client navigation (an extra server request each
  time), or exposes anything about the session beyond the cookie's presence.
- A response drawn for one cookie state is cached and served to the other:
  the HTML does not vary on `Cookie`.

## Hero

- The title or copy is missing, untranslated, or shows a raw `landing.*` key,
  in either locale.
- The hero still shows the eyebrow above the title (removed in `9ca3beb`).
- The hero still shows the "Plan my week" CTA, its pricing note, or the
  "See how it works" link.
- The decorative day notes are read by screen readers (the cluster is not
  `aria-hidden`), or contain a focusable element.
- Any of the four staggered day notes is missing or clipped by the board.
- Sunday does not show two white meal slots, with lentils for dinner.
- The note titles render in the normal width of Bricolage instead of the
  condensed `wdth 75` axis.
- The notes are not under the copy on phone or beside it on desktop.

## Hero motion

Paper: Landing page / Scroll choreography, moment 1.

- The deal-in waits for JavaScript, so the server-rendered hero sits blank
  until hydration, or never plays when hydration fails. (Not in the harness:
  it cannot load the page without JavaScript. The motion is CSS only.)
- The title is held back (copy delay above 0), so the largest paint waits on
  the animation.
- The notes all land at once instead of one after another (Friday, Sunday,
  today, then Saturday), or out of that order.
- A note ends anywhere but its drawn spot and tilt: the animation overwrote
  its `rotate`, or the final keyframe leaves a transform or partial opacity.
- Today's tape sticks before the notes have landed, or not at all.
- The drop makes the page scroll sideways, or a note pokes off the board.
- With reduced motion, anything still moves: the copy rises or a note drops
  or swings instead of the hero fading in.
- With reduced motion, the hero is invisible or appears with no fade at all
  (the zeroed duration tokens leak into the fade).

## Tagline

- The line is missing, untranslated, or not the footer's "One less thing to
  think about." / "Una cosa menos en la que pensar."
- On desktop it runs on one long line or wraps unevenly instead of two
  balanced lines; on phone it spills past four lines.
- The words run together (the spaces are lost when splitting into words).

## Tagline motion

Left-to-right word reveal linked to the scroll, after Linear's headlines.

- The line is read word by word, or twice (the hidden sentence and the words
  both reach screen readers).
- The words show before the line is on screen, or have all revealed while the
  line is still low on screen (a third of the way through its scroll), so the
  reveal is over before you arrive.
- The words reveal all at once instead of left to right, or a word stays
  blurred, faded or lifted once the line is above the middle of the screen.
- Scrolling back up does not hide the words again.
- With reduced motion a word moves or blurs, or the tagline never shows.

## How it works

- The section is missing, sits before the tagline, or has no accessible name.
- The eyebrow, title, a step heading or a step text is missing, untranslated,
  or shows a raw `landing.*` key, in either locale.
- The intro paragraph still appears next to or below the heading.
- The steps are not one ordered list of three, in the order add, plan, shop,
  each with its own `<h3>` under the section's `<h2>`.
- The visual "1 2 3" circles are read aloud on top of the list numbering.
- A visual is read by screen readers (not `aria-hidden`), or holds something
  focusable: the drawn buttons and checkboxes must not look operable to
  assistive tech.
- On desktop the step text and visual are not side by side, or step 2 does not
  put its visual on the left.
- On phone the visual does not come first, the visual heights differ from
  350 / 430 / 380, or step 1 shows more than its two chips.
- Step 2 does not show all seven days: one row on desktop, 4 + 3 on phone.
- A day note's word overflows its white slot (English words are longer, and
  the notes narrow to 72 on phone).
- The week illustration still shows the decorative "Plan week" control or toast.
- A note, chip or sticker is cut off by its panel. Only the shopping ticket
  bleeds off, and only at the bottom.
- The section overflows sideways at 390 wide.
- On narrower phones (375, and 320 for reflow) the week stops breaking 4 + 3.
- The header's "How it works" link leaves the section title under the sticky
  header.

## How it works motion

Paper: Landing page / Scroll choreography, moment 3. Linked to the scroll, not
played on a timer.

- Phone, tablet, a zoomed-in desktop (1440 at 125% lays out at 1152) or a short
  window loses the sticky stack, or a card there docks with its text below the
  screen edge or under the header.
- A browser without scroll timelines (Firefox today) gets cards that stick but
  never move, or tilted cards that never settle: it must keep today's layout.
- A stuck card slides under the sticky header, or its edge does not peek out
  above the card that covers it.
- The card being covered does not shrink back (to 0.96), or shrinks before the
  next card arrives.
- The arriving card does not come up tilted (2deg) and settle (step 2 at
  -1deg, step 3 at 1deg), or it settles anywhere else.
- Scrolling back up does not undo it (the motion follows the scroll, both
  ways).
- The step text is not readable once its card is stuck: cut off at the bottom
  of the screen or covered by the next card before it has been on screen.
- "See how it works" no longer lands on the section below the header.
- With reduced motion anything sticks, tilts or shrinks.

## What you get

- The section is missing, is not between the tagline and "Install the app", or
  has no `id="what-you-get"`, so the later nav link lands nowhere.
- The eyebrow, heading, intro, or a row title or description is missing,
  untranslated, or shows a raw `landing.*` key, in either locale.
- A row is missing, repeated or out of order (menu, list, swap, schedule,
  devices).
- The copy promises what the app does not do: leftovers, copying or sharing the
  list, Remi proposing one replacement dish, swapping in a saved week,
  excluding ingredients, or remembering the schedule from week to week.
- The rows are not a list, or the headings skip a level (the section is an `h2`,
  the rows `h3`), so screen readers cannot walk them.
- An icon is read aloud or is focusable, a tile shows no icon, or a tile loses
  its colour or tilt.
- Desktop: the rows do not sit beside the heading column, tiles are not 52, or
  the heading is not 56/58. Phone: the rows do not sit under the heading, tiles
  are not 44, or the heading is not 40/42.
- A hairline is missing between rows, or one shows under the last row.

## What you get motion

Paper: Landing page / Scroll choreography, moment 4.

- The rows have already played before the list is on screen, or never play.
- Without JavaScript, or before hydration, the rows are invisible.
- The rows all land at once instead of top to bottom, 80ms (`--stagger` x2)
  apart, or a sticker lands out of step with its row.
- A sticker pops from nothing (`scale(0)`), or ends anywhere but its drawn
  tilt: the animation overwrote its `rotate`, or leaves a transform behind.
- The heading column moves (only the rows arrive).
- Hovering a row moves its sticker: the rows are not links, so nothing should
  look clickable.
- It plays again every time the list scrolls back into view.
- With reduced motion a row or sticker moves, or the list never shows.

## Install the app

Written before the section was implemented. The site already ships a web app
manifest; this section teaches people who have never installed a web app how
to put Remi on their home screen.

- The section is missing, is not right after "What you get" (before the
  statement), has no `id="install"`, or is not named by its heading.
- The eyebrow, heading, intro, a platform tab or a step is missing,
  untranslated, or shows a raw `landing.*` key, in either locale.
- The platform picker is not a tablist of iPhone, Android and Computer, its
  selected tab does not control the visible panel, or arrow keys do not move
  between tabs.
- More than one platform's steps show at once, or none do.
- A platform's steps are not one ordered list, or a step does not name the
  button to tap with the words the phone shows ("Share", "Add to Home
  Screen", "Install").
- The drawn button glyphs are read aloud or focusable.
- The server-drawn page shows nothing until JavaScript runs (the iPhone steps
  must be there without JavaScript).
- An iPhone visitor lands on the Android steps, an Android visitor on the
  iPhone ones, or a computer visitor on a phone's.
- When the browser offers its own install prompt, there is no one-tap
  "Install Remi" button; when it does not, a dead button shows anyway.
- Tapping "Install Remi" does not open the browser's prompt, or the button
  stays after the prompt was answered.
- Opened from the installed app, the section still asks to install instead of
  saying it is already installed.
- The section overflows sideways at 390 or 320 wide, or the tabs wrap.
- The manifest stops being valid: missing name, start URL, standalone display
  or the 192 and 512 icons.

## Statement

- The statement is missing, untranslated, or out of order (it follows "What you
  get").
- It is marked up as a second `h1`, or pollutes the heading outline.
- The second sentence is not tomato, or the two sentences run together with no
  space.
- The headline is not 72/76 on desktop or 40/44 on phone, the text is not
  centred, the desktop paragraph is wider than 520, or the phone headline gets
  less than Paper's 342 (the tomato sentence then breaks in two).
- Either section makes the page scroll sideways at 390.

## FAQ

- The section has no `id="faq"`, or is not named by its heading.
- The eyebrow, heading, a question or an answer is missing, untranslated, or
  shows a raw `landing.*` key.
- There are not exactly three items, or any item but the first starts open.
- Clicking a question does not open it, clicking it again does not close it,
  or opening one closes or resets another.
- A closed answer is still visible, or an open one is not.
- The keyboard cannot reach a question, or Enter does not toggle it.
- The browser's own disclosure triangle shows beside the plus.
- Once at rest, an open item shows the plus, a closed one the minus, or both
  at once; an icon is read aloud by screen readers.
- Opening does not run the answer's height and fade and the icon swap in 200ms,
  or closing does not take the answer away in 150ms (where `::details-content`
  and `interpolate-size` exist; elsewhere the height changes at once).
- Under reduced motion anything moves or changes height over time, instead of
  the answer and icons only fading.
- An answer promises something the app cannot do: a leftovers setting, a
  shared or family account, or a recipe minimum other than the app's (one
  lunch and one dinner to start, five or more for variety).
- On desktop the heading is not left of the list; on phone it is not above it.
- A long question squeezes the icon or pushes it off the screen at 390.

## Final call to action

- The title, the line under it or either link is missing or untranslated.
- "Create account" does not reach `/signup`, "I already have an account" does
  not reach `/login`, or either loses `/es`.
- The tape strips are read by screen readers, or cover a link.
- The note title renders in the normal width of Bricolage instead of the
  condensed `wdth 75` axis.
- On phone the button is not full width, or the links sit beside the copy.
- On desktop the links are not beside the copy.
- The tilted note or its tape makes the page scroll sideways.
- The note is not the last thing on the page before the footer.

## Final call to action motion

Paper: Landing page / Scroll choreography, moment 5.

- The note has already landed before it is on screen, or never lands because
  the page cannot scroll far enough to trigger it.
- Without JavaScript, or before hydration, the note is invisible.
- The note slides in flat instead of swinging up from -8deg, past its tilt
  and back; or it ends anywhere but its drawn tilt (-1.5deg phone, -1.2deg
  from 40rem), or leaves a transform behind.
- A tape sticks before the note has settled, both stick at once, or one ends
  shorter than drawn.
- The button pulses or scales by itself: press feedback is only for presses.
- It plays again every time the note scrolls back into view.
- With reduced motion the note or a tape moves, or the note never shows.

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
Responsive checks also cover the hero at 320, 375, 1200 and 1280 pixels,
plus How it works at 320 and 375 pixels.
The hero deal-in is paused at 160, 380, 560 and 820ms and saved as
`e2e/artifacts/landing/hero-motion-{ms}.png`; the tagline words (in Spanish) at 15, 25,
35 and 50% of the line's scroll as `tagline-motion-{width}-{percent}.png`; the stickers at 200, 360
and 1000ms as `features-motion-{width}-{ms}.png`; the final note at 120,
320, 470 and 900ms as `cta-motion-{width}-{ms}.png`; the step stack with
each step docked as `how-motion-step-{n}.png`, and docked on screens the
cards barely fit (1440 x 700, 1152 x 720, 375 x 667) as
`how-motion-{width}x{height}.png`; reduced motion runs last,
because the media setting stays on for the session.

Limits: the signed-in state is stubbed in the browser, so the server-rendered
first paint is always the signed-out one. Not covered: real phones, screen
readers, the Paper comparison (done by eye from the screenshots).
