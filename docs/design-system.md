# Remi: design system spec

Status: **agreed direction, not built yet** (2026-11-12; updated 2026-11-13 with the header and the white secondary button; consistency pass 2026-11-15). This is the source of truth for the Paper file's "Design System" page. Code comes after Paper.

Builds on:
- `docs/website-initial-brief.md`: concept "La puerta de la nevera", audience, tone, motion ideas.
- `docs/design-tokens-inventory.md`: what the app consumes today and the gaps.
- [maximatherapy.com](https://maximatherapy.com/), as the visual reference: saturated primaries on a warm sand ground, rounded type, pill buttons, flat geometric shapes, stacked tilted cards, snappy expo-out and bounce motion.
- The existing Paper file (`Remi` › Design System): tokens, Day card, Week switcher, mobile week views.

Where this spec disagrees with the inventory's "Decisions already made" section, this spec wins. The table below lists those changes.

| Topic | Before (inventory / brief) | Now |
|---|---|---|
| Brand / action color | Tomato `#D93A17` for actions, blue only for "locked" | **Blue `#2668FD`** is the brand and the action color. Tomato is a pop color for illustration and celebration moments |
| Background | Cream `#FBF5E8` | **Sand `#F3EFE0`** (already in Paper) |
| Text face | DM Sans | **Geist** (already in Paper) |
| Handwritten accent | Caveat | **None.** Warmth comes from color, shape and motion |
| Play in the app | Notes with ±1–2° tilt in the planner | **The app stays calm and flat; play lives at the edges** (see §1) |

## 1. Principles

1. **Calm app, playful edges.** The planner, shopping list, forms and settings are ordered: white surfaces, hairline dividers, no tilt, one accent. Tilted stacked cards, color fields, geometric shapes and bounce motion appear only on the landing page, in empty states, at the lock and accept moments, on the shopping ticket, and on the 404 and offline screens.
2. **One brand color, used for meaning.** Blue marks "you are here", the main action and "this is safe". Tomato, butter, basil and grapefruit never carry an action. They decorate, celebrate and categorize.
3. **Type does the heavy lifting.** Use big condensed Bricolage numerals and dates, and quiet Geist labels. Hierarchy comes from scale and weight, not from boxes.
4. **Flat and rounded.** Cards use borders, not shadows. Only floating layers (popover, sheet, dialog) get a shadow. Corners are generous and buttons are pills.
5. **Accessible by contract.** Text meets WCAG 2.2 AA, hit targets are 44 px or larger, focus is visible, and `prefers-reduced-motion` turns every bounce into a fade.

## 2. Color

Mood: **a kitchen fridge door in daylight**. The sand comes from the enamel door. The ink is a marker. The blue is a magnet. The tomato, butter and basil are the fruit magnets and sticky notes.

### 2.1 Primitives

Existing Paper tokens are kept as they are. New ones are marked **new**.

| Ramp | Steps | Use |
|---|---|---|
| `sand` | 50 `#F3EFE0` · 100 `#EFEAD9` · 200 `#E7E1CE` · 300 `#D9D2BC` · 500 `#A39D8B` · **600 `#8A8474`** · 700 `#6B6658` · 800 `#5E5A4E` · 950 `#1C1B17` | Ground, dividers, muted text, ink |
| `blue` | 50 `#EEF3FF` · 100 `#DCE7FF` · 500 `#2668FD` · 600 `#1B4FD1` · 700 `#153CA3` | Brand, action, current, locked |
| `tomato` **new** | 50 `#FFEDE6` · 500 `#FD4401` · 600 `#D93A17` · 700 `#B32E12` | Illustration pop, error |
| `butter` **new** | 100 `#FFF1B8` · 400 `#FDCB40` · 800 `#6E5200` | Notes, highlights, warning |
| `basil` **new** | 50 `#E8F6E5` · 500 `#6CC46A` · 700 `#2F7A33` | Shopping, done, success |
| `grapefruit` **new** | 200 `#FFC7C2` | Section fields on the landing page only |
| `white` / `black` | `#FFFFFF` / `#000000` | `black` is not used by any component: the scrim is ink at 40%. Text never uses pure black |

### 2.2 Semantic roles

Components use only these. They map to primitives, which keeps a future dark mode possible.

| Token | Value | Notes |
|---|---|---|
| `--color-bg-page` | sand-50 | Replaces `--background` |
| `--color-bg-surface` | white | Header, cards, sheets, nav pill, secondary buttons |
| `--color-bg-fill` | sand-50 | Icon buttons on white, selected menu row |
| `--color-bg-fill-hover` | sand-100 | |
| `--color-bg-brand-soft` | blue-50 | "Back to this week" button, today tint |
| `--color-bg-overlay` | ink (sand-950) at 40% | Sheet, drawer and dialog scrim |
| `--color-text-primary` | sand-950 | |
| `--color-text-secondary` | sand-700 | Labels ("Lunch"), captions, past meals |
| `--color-text-dimmed` | sand-600 | **Large text only** (past-day numerals of 24 px or more) |
| `--color-text-brand` | blue-600 | Brand-colored text of any size, on any light ground |
| `--color-text-on-brand` | white | |
| `--color-action` / `-hover` / `-pressed` | blue-500 / 600 / 700 | Replaces `--brand-solid` |
| `--color-border-subtle` | sand-200 | Card outlines, dividers |
| `--color-border-control` | sand-600 | Inputs and checkboxes (3:1 against white) |
| `--color-border-current` | blue-500 | Today's day card |
| `--color-focus-ring` | blue-500 | 2 px ring with a 2 px offset |
| `--color-status-error-bg` / `-text` | tomato-50 / tomato-700 | |
| `--color-status-success-bg` / `-text` | basil-50 / basil-700 | |
| `--color-status-warning-bg` / `-text` | butter-100 / butter-800 | |
| `--color-status-info-bg` / `-text` | blue-50 / blue-700 | |
| `--color-theme` | sand-50 | PWA `theme_color` / `background_color` |

**Meaning map:**
- **blue** = brand, primary action, today, current week, locked.
- **basil** = shopping and done.
- **butter** = a note, office or eat-out context, warning.
- **tomato** = celebration, illustration, error.
- **grapefruit** = landing page background fields.

### 2.3 Contrast checks (WCAG 2.x ratio)

| Pair | Ratio | Verdict |
|---|---|---|
| ink on white / on sand-50 | 17.2 / 15.0 | AA |
| sand-700 on white / sand-50 / sand-100 | 5.7 / 5.0 / 4.8 | AA, text of any size |
| sand-600 on white / sand-50 | 3.7 / 3.2 | **Large text only** (≥24 px, or ≥19 px bold) |
| sand-500 on white | 2.7 | **Fails.** Decoration only. Paper uses it today for past-day numerals, so switch those to sand-600 |
| white on blue-500 / blue-600 | 4.7 / 6.8 | AA (primary button and its hover) |
| blue-500 on white / on sand-50 | 4.7 / 4.1 | AA on white. On sand, large text only, so use blue-600 there (5.9) |
| blue-600 / blue-700 on blue-50 | 6.1 / 8.6 | AA |
| white on tomato-500 | 3.5 | **Fails.** Use ink on tomato-500 (4.9), or tomato-700 with white (6.3) |
| tomato-700 on tomato-50 | 5.6 | AA (error) |
| basil-700 on white / basil-50 | 5.3 / 4.7 | AA (success) |
| butter-800 on butter-100 | 6.5 | AA (warning) |
| ink on butter-400 / basil-500 / grapefruit-200 | 11.3 / 8.0 / 11.7 | AA (notes and illustration labels) |
| sand-200 / sand-300 borders on white | 1.5 or less | Decoration only. Never the only edge of an input, checkbox or icon-only control. A button with a text label may use one (secondary), because its label identifies it |

## 3. Typography

| Token | Value |
|---|---|
| `--font-display` | "Bricolage Grotesque" (replaces `--headings`) |
| `--font-text` | "Geist" (replaces `--body`) |
| Condensed numerals | Bricolage at `font-variation-settings: 'wdth' 75`, bold, `tabular-nums`. Day numbers, week dates, quantities on the ticket |

| Role | Font | Size / line | Weight | Tracking | Use |
|---|---|---|---|---|---|
| `mega` **new** | display | 120 / 104 | 800 | -0.05em | Landing hero word on desktop (Maxima-scale) |
| `hero` | display | 72 / 68 | 800 | -0.04em | Landing hero on mobile, 404 |
| `display` | display | 44 / 44 | 700 | -0.02em | Page titles, Paper section titles |
| `large-title` | display condensed | 32 / 36 | 700 | -0.01em | Week date on desktop, day numerals on mobile |
| `title` | display condensed | 24 / 28 | 700 | -0.01em | Week date on mobile, card titles |
| `headline` **new** | text | 17 / 22 | 600 | 0 | Meal names, list items |
| `body` | text | 16 / 22 | 400 | 0 | Paragraphs, inputs (16 px or more, so iOS doesn't zoom on focus) |
| `callout` | text | 15 / 20 | 500 | 0 | Buttons, menu rows |
| `caption` | text | 13 / 18 | 500 | 0 | Slot labels ("Lunch"), eyebrows, helper text |

- Weights: 400, 500, 600, 700, plus 800 for the display face only.
- Never set text below 13 px.
- Copy stays short with a full stop at the end, as in the brief's tone section.
- Wordmark: lowercase "remi" in Bricolage 800, blue-500 on the white header (4.7:1) or on sand at 24 px or more. The tomato version is allowed for celebrations and merch.

## 4. Spacing and layout

- Base unit is `--spacing: 4px`. The scale in units is 0, 0.5, 1, 1.5, 2, 3, 4, 5, 6, 8, 10, 12, 16, 24. The 24 step is the landing section gap.
- Semantic: `--spacing-stack-sm` 8 · `stack-md` 16 · `stack-lg` 24 · `section` 48 (app) / `section-landing` 96 · `card-pad` 20 / `card-pad-compact` 16 (phone) · `control-pad-x` 20 · `page-gutter` 16 mobile, 32 tablet, 64 desktop.
- Containers: `--container-auth` 400, `--container-sheet` 480 (bottom sheet on phone and tablet, the shopping list sheet on desktop), `--container-dialog` 520, `--container-reading` 640 (single-column pages, tablet week), `--container-content` 1200.

### 4.1 App layout: the fridge door

The home screen answers "what are we eating tonight?" first. The week is one board, the fridge door, with day notes stuck on it. Hierarchy comes from time, not from equal columns.

- **Header.** A shared white bar with the wordmark and the account control only (see §4.2). `--size-top-bar` 56 on phone, `--size-top-bar-lg` 88 on desktop. Page controls (the week pill, the desktop nav pill, the Shopping list button and the main action) are not in the header. They sit in their own row below it, on the page background (Paper: Design System › Layout). Phone shows the week pill only there.
- **Tonight first.** On phone, a lifted "Today" card wrapped in the blue current ring (`--color-border-current`, 2px): Thu 14 with the lock magnet, then lunch and dinner slots. Both meals are always shown. Dinner is the hero, a brand-soft slot with the dish name in display type. After dinner it becomes "Tomorrow". On desktop it's the today note, with the same ring.
- **Rule:** every day card, row and stack always shows both lunch and dinner. Covered slots say the context (Office, Eating out); empty slots offer an action.
- **The board.** One `--color-sand-100` surface with `--radius-sheet` corners. Day notes are white `--radius-surface` surfaces with `--radius-inner` meal slots.
  - Past days stack behind the Tonight card on phone (two card edges, "Show 3 past days" expands them) and form a stack (`--size-past-stack` 120) on desktop.
  - Today is upright, lifted with the note shadow, and the widest note (`--size-note-today` 300, 260 at `lg`).
  - Upcoming notes share the remaining width (min `--size-day-col-min` 144, about `--size-note` 180 at xl) with a ±1.5° tilt on desktop and ±0.75° on phone.
  - Empty slots are dashed and say what to do ("Let Remi choose").
  - The board hugs its notes. It never stretches into empty columns.
- **Shopping list button.** On desktop, a secondary button with a ticket icon and the open-item count (a sand pill) sits next to the main action in the page controls. It opens the list as a 480 sheet from the right. On phone it's the Shopping item in the floating pill. The list itself keeps the ticket look (torn edge). This replaces the docked panel from the brief.
- **Floating pill (phone and tablet).** An ink nav pill (Week, Recipes, Shopping), `--size-float-pill` 60, 8 above `env(safe-area-inset-bottom)`, plus a round blue action that changes with the page (plan the week, add a recipe, add an item). It replaces the bottom nav and the sticky action bar. The scroll area gets 60 + 8 + 16 bottom padding.
- Breakpoints (mobile first):
  - Below 768: Tonight card, then the board as a vertical list, 16 gutter, floating pill, bottom sheets. From `sm` 640 the auth card is no longer full width.
  - `md` 768: the same structure centered at 640, 32 gutter, floating pill stays.
  - `lg` 1024: the header grows to 88 and the desktop nav pill replaces the floating pill. The board becomes one row, the past stack folds into a chip, today is 260, and notes are 144.
  - `xl` 1280: the full board. Content stops at 1200 and centers.

### 4.2 Header

One row at the top of every screen. It owns two things, the wordmark and the account control. Paper: Design System › Header.

- **Surface.** White (`--color-bg-surface`) bar on the sand page, with no divider. 88 tall on desktop (gutter 40, content 1200), 56 on phone (gutter 16).
- **Brand (always).** Lowercase "remi" in Bricolage 800, `--color-action`, 30 on desktop and 24 on phone. It links home. `aria-label` "Remi, home", 44 tap height.
- **Account (always, except on auth pages).**
  - Signed out, desktop: Log in (`ghost`) and Sign up (`secondary`).
  - Signed out, phone: Log in only (`secondary`). Sign up lives in the landing hero.
  - Signed in: one avatar button (first initial, Bricolage 700 on `--color-butter-400`, 44 on desktop, 36 inside a 44 tap on phone) that opens the account menu. It has `aria-haspopup="menu"`, `aria-expanded` and the label "Account, {name}". The full name is not shown in the bar.
  - Account buttons are never `brand`: the page owns the one blue button.
- **Account menu.** A popover (§5) 280 wide, end-aligned to the avatar, 8 below it. It shows the name and email, then a Log out row (44 tall, radius 14). Esc and an outside click close it and focus returns to the avatar. There is room for Settings and a language switch later.
- **Log out.** No confirmation, because logging back in is one tap. It returns to the landing page. If it fails, the menu stays open with an inline error.
- **States.**
  - Auth pages (log in, sign up, reset, 2FA): the wordmark only. The form is the only action.
  - Session loading: two grey placeholders (`--color-sand-200`) the width of the signed-out buttons, so nothing jumps. The account zone has `aria-busy`.
- **Not in the header:** the week pill, page actions, nav, a divider, the user's full name. The skip link comes before it, and the wordmark is the first link inside `<header>`.

## 5. Shape, elevation, rotation

| Token | Value | Use |
|---|---|---|
| `--radius-pill` | 999 | **Touch.** Buttons, icon buttons, chips, nav pill, segmented control, badges |
| `--radius-surface` | 24 | **Read.** Day notes, cards, popovers, dialogs, toasts |
| `--radius-sheet` | 32 | Bottom sheet (top corners only), the board, landing cards |
| `--radius-inner` | 14 | **Nest.** Anything inside a surface: meal slots, menu rows, images. Inner = outer − padding (24 − 10) |
| `--radius-mark` | 8 | **Fill in.** Inputs, selects, textareas, checkbox, square badges. Also the top corners of the shopping ticket |
| `--border-hairline` / `--border-strong` | 1 / 2 | Dividers / today outline and focus |
| `--shadow-popover` | `0 8px 24px rgb(28 27 23 / 12%), 0 0 0 1px rgb(28 27 23 / 6%)` | Menus |
| `--shadow-sheet` | `0 -8px 32px rgb(28 27 23 / 14%)` | Bottom sheet, shopping list sheet |
| `--shadow-note` **edge only** | `0 2px 0 rgb(28 27 23 / 8%)` | Landing paper notes, shopping ticket |
| `--rotate-note` | ±1.5deg | Upcoming day notes on the desktop board, empty-state and landing notes, the shopping ticket body. Alternates by position: −1.5, +1, −1, +1.5 (×[−1, +⅔, −⅔, +1]) |
| `--rotate-note-phone` | ±0.75deg | Day rows on phone, same pattern: −0.75, +0.5, −0.5, +0.75 |
| `--rotate-stack` | ±4deg | Middle cards of the landing stack, the torn ticket stub, 404 and offline illustrations (no text) |
| `--rotate-stack-wide` | ±8deg | Back card of the landing stack only. The ceiling for any tilt |

Rotation rules (Paper: Design System › Rotation):
- Today, past days, the stack's front card and every control stay at 0°. Never tilt buttons, inputs, chips, menus, tables or text on their own.
- Anything that carries text stops at 1.5°. The 4° and 8° angles are for surfaces without text.
- The landing stack pivots on the bottom center (`transform-origin: 50% 100%`): back −8°, then +4°, −4°, front 0°. A second stack mirrors the signs.
- Tilt is drawn on an inner layer. The hit area, layout box and focus ring stay upright.
- Tilt is a static pose, so reduced motion keeps it. Nothing animates into its angle.

Primitives stay plain. Shape personality is spent on three fridge-door objects only:
- the **shopping ticket** (the list sheet), with a torn zigzag bottom edge;
- the **lock magnet**, round, white when idle and pop-colored when locked;
- the **today note**, upright and lifted with the note shadow, while the other notes sit flat and tilted.

In code, surfaces use `corner-shape: squircle` where supported, with plain `border-radius` as the fallback.

## 6. Motion

| Token | Value | Use |
|---|---|---|
| `--duration-fast` | 120ms | Hover, press |
| `--duration-base` | 200ms | Menus, tabs |
| `--duration-slow` | 320ms | Sheets, dialogs |
| `--duration-gesture` | 450ms | Magnet *clac*, card swap, ticket tear |
| `--duration-loader` | 1400ms | Loading dots, skeleton pulse |
| `--duration-toast` | 3000ms | Toast without an action stays this long (a display time, not an animation) |
| `--duration-toast-action` | 5000ms | Toast with an action (Undo) stays this long |
| `--ease-standard` | `cubic-bezier(.2, 0, 0, 1)` | Default |
| `--ease-out` | `cubic-bezier(.16, 1, .3, 1)` | Expo-out entrances (Maxima) |
| `--ease-bounce` | `cubic-bezier(.17, .67, .3, 1.33)` | Gestures at the edges only |
| `--stagger` | 40ms | Card-deal cascade when Remi fills the week |
| `--press-scale` | 0.97 | Buttons, icon buttons, chips, the floating action. Over `--duration-fast` with `--ease-standard`, both ways. Dropped under reduced motion |

Rules (Paper: Design System › Motion): motion must explain a change; animation durations stay between 120 and 450 ms (the loader is the only exception; the toast durations are display times, not animations); nothing loops except the loader; `--ease-bounce` is for the edges only; reduced motion turns every move, bounce, flip and cascade into a fade over `--duration-base`.

These are the named moments (Paper: Design System › Motion · Moments, as 4-frame storyboards). Under reduced motion, each one becomes a fade lasting `--duration-base`.
- **Lock:** hold for 1 s while a blue ring fills (linear). At 1 s the magnet lifts 6, then snaps down in pop over `--duration-gesture` with `--ease-bounce`, and the phone vibrates where it can. Letting go early drains the ring over `--duration-base`; unlocking uses `--ease-out` with no bounce. Reduced motion: the ring still fills, the magnet fades to pop.
- **Generate:** each day card drops 16 and fades in over `--duration-slow` with `--ease-out`, `--stagger` 40 apart (Sunday starts at 240, all settled at 560). This replaces the gray skeleton. Reduced motion: the whole week fades in at once.
- **Accept:** the dashed proposal cards turn solid and dip 5 with `--ease-bounce` over `--duration-slow`, then a tomato and butter burst of geometric shapes plays once over `--duration-gesture`; the toast enters after.
- **Swap:** only the meal slot flips on its Y axis (0 → 90 → 0) over `--duration-gesture` with `--ease-standard` (in-app, so no bounce). The dish swaps at 90°.
- **Shop:** the tick lands over `--duration-fast`, the strike draws left to right over `--duration-slow` with `--ease-out`; rows never move. Completing the list tears the stub off over `--duration-gesture` with `--ease-bounce`; the stub rests at 4°.

## 7. Sizes

| Token | Value |
|---|---|
| `--size-hit` | 44. Minimum tap area for anything interactive, even when it looks smaller |
| `--size-control` | 44: buttons, inputs, selects, icon buttons, segmented control |
| `--size-control-lg` | 48: the main action only ("Plan next week" on desktop), one per screen |
| `--size-control-sm` / `--size-chip` | 32 visible for dense spots (`sm` button, chip). The tap area still extends to 44 |
| `--size-control-xl` | 60: the floating pill's round action and landing calls to action |
| `--size-icon-sm` / `-md` / `-lg` / `-xl` | 16 (stroke 2.75) / 20 (2.2) / 24 (2.2) / 48 (stroke 1.5, so it draws at 3 px; empty states only). No other icon size. See §7.1 |
| `--size-check` | 22 |
| `--size-badge` | 20 |
| `--size-dot` | 6 (the "This week" indicator) |
| `--size-handle` | 36 × 4 (sheet grab bar) |

Shell sizes (top bar, floating pill, board notes, safe areas) belong to layout, in §4.1.

A secondary button is white with a 1px `--color-sand-300` edge, so it reads on both sand and white surfaces. The text label carries the button, so the faint edge is allowed here (see the exception in §2.3). An icon-only secondary button has no label, so its edge is sand-600 (provisional, it may flip to a fill; §10).

Icon strokes use round caps and joins, at the widths in §7.1. Icons use `currentColor`, never a hex value.

### 7.1 Iconography

Paper: Design System › Icons. The sheet holds the full set, sizes and stroke, color, rules, and the list of existing artboards to fix.

- **Set.** [Lucide](https://lucide.dev), outline only, 24-unit grid, `fill="none"`, round caps and joins. Only the icons below. Ask before adding one.

  | Group | Name → Lucide |
  |---|---|
  | Navigation | Previous `chevron-left` · Next `chevron-right` · Expand `chevron-down` · Back `arrow-left` · Forward `arrow-right` · Close `x` · External link `external-link` |
  | Planner | Week `calendar` · Lock `lock` · Unlock `lock-open` · Let Remi choose / swap `shuffle` · Add `plus` · Office `briefcase` · Eating out `utensils` |
  | Shopping | Shopping list `receipt-text` · Done `check` · Partly done `minus` · Remove `trash-2` |
  | Recipes | Recipes `book-open` · Search `search` · Edit `pencil` · Vegetarian `leaf` |
  | Status and feedback | Info `info` · Success `circle-check` · Warning `triangle-alert` · Error `circle-alert` |
  | Account | Settings `settings` · More `ellipsis` · Log out `log-out` · Language `globe` (later) |

- **Retired from code.** `SparkleIcon` is banned; use shuffle. `ShoppingCartIcon` becomes receipt-text, because shopping is the ticket. `RefreshIcon`, `SunIcon` and `FridgeIcon` aren't imported anywhere, so delete them.
- **Sizes and stroke.** There are four sizes. The stroke is set in the 24 grid, so it scales with the icon:

  | Size | Stroke | Renders at | Pairs with |
  |---|---|---|---|
  | 16 `sm` | 2.75 (`--stroke-icon-bold`) | 1.83 px | 13 caption (field error, hint, badge); 15 in 32-tall controls (chip, `sm` button, segmented control); icon button `sm` |
  | 20 `md` | 2.2 (`--stroke-icon`) | 1.83 px | 15 in 44 controls (button `md`, menu row, standalone link); 16 in button `lg` (48); 16 body (input icons); icon button `md` |
  | 24 `lg` | 2.2 | 2.2 px | 17 headline (list rows, nav pill, sheet titles); icon buttons `lg` (48) and `xl` (60) |
  | 48 `xl` | 1.5 | 3 px | Empty states only |

  16 and 20 render at the same 1.83 px, which matches the stem of Geist 500–600, so small icons don't look lighter than their labels. Gaps: 6 next to a 16 icon, 8 next to a 20, 10 for a leading icon in an input, 12 next to a 24 (10 inside an `xl` button, see §8.1.1).
- **Optical alignment.** Center the icon on the control or line box, not on the baseline. On wrapping text (field error, banner), pin the icon to the first line: offset = (line height − icon) / 2, so 1 px for 16 on 18. In a pill, the side with the icon loses 4 of padding. Lucide glyphs are pre-balanced, so don't nudge them.
- **Color.** An icon inherits the text color of its context: ink, secondary, brand, on-brand, or `--color-status-*-text` on its own `-bg`. No two-tone, filled or multi-color icons in the app; color shapes belong to the illustration kit (§8.4). An icon that carries meaning needs 3:1 against its ground (WCAG 1.4.11), so `--color-text-dimmed` is the lightest allowed. Hover, pressed and disabled come from the parent control, never from the icon. In Paper, set the stroke to the label's token, because Paper turns `currentColor` into black.
- **Rules.**
  - An icon-only control needs an `aria-label` that names the action and its target ("More for Thursday").
  - An icon next to a visible label is decorative: `aria-hidden="true"` and `focusable="false"`.
  - Every icon button has a 44 hit area (`--size-hit`), even when it draws at 32.
  - No sparkles, at any size. "Let Remi choose" and every swap use shuffle.
  - A destructive action always carries a text label. Never a lone trash icon; in a dense row it goes into the More menu with its label.

## 8. Components

Status: **Paper** = already drawn in Paper, **fix** = drawn but needs the changes listed, **new** = not drawn yet.

### 8.1 Primitives

| Component | Variants / states | Status |
|---|---|---|
| Button | See §8.1.1 | Paper (Button artboard). Done |
| Icon button | `Button` with `iconOnly`: a circle, width = height, `aria-label` required | Paper (Button › Icon only). Done |
| Text link | inline (always underlined), standalone (own line, 44 tap, optional icon); default, hover, pressed, focus, disabled | Paper (Text link). Done |
| Badge / count | count: brand (white on blue-500) or neutral (ink on sand-200), 20 (`--size-badge`), pill, tabular, 99+ cap, hidden at 0; status: 24 pill, 13/600, status pairs, optional 6 dot; square tag with `--radius-mark` for categories. Never a control | Paper (Badge). Done |
| Chip / toggle pill | filter (off: white + sand-300 edge; on: ink fill + check), context (on: butter-100, butter-400 edge, butter-800 label, with icon), `aria-pressed`, hover, focus, disabled; 32 visible, 44 tap | Paper (Chip & Segmented control). Done |
| Segmented control | 2–3 equal segments in a 44 sand-200 track, selected = white pill with ink 600 label; hover, focus (ring on selected, arrows move it); `radiogroup` | Paper (Chip & Segmented control). Done |
| Input / select / textarea | See §8.1.2 | Paper (Input & Field). Done |
| Checkbox | form: 22 box, `--radius-mark`, 2px border-control, checked/indeterminate fill action + white mark 16 at stroke 3, focus ring on the box, error border + message; shopping: the ticket's hand-drawn tick and pencil strike, focus on the row | Paper (Checkbox, Shopping ticket). Done |
| Menu / popover | header label, 44 rows on radius 14 (20 icon, label, 20 trailing lane for a shortcut or check), selected (sand-50 + check), divider, footer action in brand; row states default, hover sand-100, focus inset ring, pressed sand-200, disabled 40%, destructive tomato-700. See §8.1.5 | Paper (Menu). Done. The swap menu in Day card and the account menu in Header follow it |
| Bottom sheet | handle, title, scrolling body, sticky footer with block buttons; full width on phone, 480 centered from md. See §8.1.6 | Paper (Sheet). Done |
| Dialog | title, body, actions; confirm, destructive, form; end-aligned actions on desktop, stacked blocks on phone. See §8.1.7 | Paper (Dialog). Done |
| Drawer | `Sheet` with `side="end"` from lg: 480, full height, header with 44 close, scrolling body, sticky footer. See §8.1.6 | Paper (Drawer). Done |
| Card | default (pad 20), compact (pad 16), current (2px border-current ring); interactive: hover sand-300 edge, focus ring, pressed sand-100; never nested. See §8.1.8 | Paper (Card). Done |
| Divider | 1px border-subtle: horizontal, inset (starts at the text), vertical, with label. Space before lines | Paper (Divider & Page header). Done |
| Page header | optional eyebrow or back link, title (display 44 from lg, title 24 below), optional description, actions at the end (one icon button on phone) | Paper (Divider & Page header). Done |
| Banner / callout | See §8.1.3 | Paper (Banner). Done |
| Toast | See §8.1.4 | Paper (Toast). Done |
| Empty state | illustration slot (160 full page, 120 in a card, 48 icon-style compact), title (32 / 24 / 17), one sentence, one Button; full page, in a card, compact. Illustrations come with the kit (§8.4) | Paper (Empty state). Layout done, art to do. A playful edge |
| Skeleton / loading dots | skeleton: sand-200 shapes on the real surfaces (sand-300 straight on sand), pulse 100 → 70% over `--duration-loader`, static under reduced motion, shows after 300 ms and stays 500 ms; dots: the Button's pending, opacity wave over 1400 ms. Never for generate (card deal) | Paper (Loading). Done |

#### 8.1.1 Button

One component for every tappable label. Always a pill. Pick a variant for meaning and a size for weight, and never restyle a button locally.

| Variant | Fill / text | Use |
|---|---|---|
| `brand` | `--color-action` / white | The main action, one per screen: Plan next week, Save recipe, the floating + |
| `primary` | `--color-text-primary` (ink) / white | A strong neutral where blue would compete: confirm in a sheet that already has brand, the selected nav item |
| `secondary` (default) | `--color-bg-surface` (white) + 1px `--color-sand-300` edge / ink | The everyday button, on sand or on white: Shopping list, Cancel, Sign up. Replaces the old sand secondary and `tertiary` |
| `soft` | `--color-bg-brand-soft` / `--color-text-brand` | Brand-tinted but quiet: This week, Let Remi choose |
| `danger` | `--color-status-error-text` / white | Confirm a destructive step, only inside its dialog |
| `danger-subtle` | `--color-status-error-bg` / `--color-status-error-text` | The entry point to a destructive step |
| `ghost` | none / `--color-text-secondary` | Low-priority or repeated actions: Show past days, Skip, inactive nav items |

| Size | Height | Padding x | Text | Icon | Gap |
|---|---|---|---|---|---|
| `sm` | 32 (44 tap area) | 12 | 13 | 16 | 6 |
| `md` (default) | 44 | 18 | 15 | 20 | 8 |
| `lg` | 48 | 22 | 16 | 20 | 8 |
| `xl` | 60 (`--size-control-xl`) | 28 | 17 | 24 | 10 |

Icon sizes follow §7.1: there is no 18 or 22. `iconOnly` uses 16 at `sm`, 20 at `md`, and 24 at `lg` and `xl`.

Labels are Geist 600.
- **Icons:** the side with the icon loses 4 of padding (18 → 14 at `md`). A `count` sits in a 28 pill with 8 end padding: sand-100 on a white button, white on a filled one. `iconOnly` makes a circle.
- **States:**
  - Hover moves one step darker (brand → `--color-action-hover`, secondary white → sand-50, ghost gains sand-100). Desktop only.
  - Pressed moves two steps darker and scales to 0.97 over 120ms.
  - Focus (keyboard only) draws a 2px gap in the surface color, then a 2px `--color-focus-ring`.
  - Pending swaps the label for three dots, keeps the width, and sets `aria-busy`.
  - Disabled is 40% opacity with no hover.
- **Groups:** hug by default, with gap 8 and the main action last. In phone sheet footers the buttons are `block`: the main action first at `lg`, the escape below as `ghost`. Never put two `brand` buttons side by side.
- **Props:** `variant`, `size`, `leadingIcon`, `trailingIcon`, `count`, `iconOnly`, `block`, `pending`, `disabled`.

#### 8.1.2 Input and Field

- **Field:** label (callout 15, 600, ink), 8, control, 6, hint or error (caption 13). Label, hint and error sit flush with the left edge of the box. Optional fields add "(optional)" in secondary text; no asterisks.
- **Controls** (text, number, select, textarea): white box with `--radius-mark`, 44 tall (textarea min 96), 1px `--color-border-control`, text 16/22, padding 14 (select: 12 end padding with a 20 chevron in `--color-text-secondary`). Squarer than a button on purpose: you fill it in, you don't tap it. Placeholder in sand-700, an example, never the label.
- **Number:** `inputmode="decimal"`, tabular figures, unit as a secondary suffix, no spinner, width that fits the value.
- **Textarea:** same radius, grows with content, padding 12 / 14. Counter only with a limit.
- **States:** hover border sand-700 (desktop); focus border `--color-focus-ring` plus the shared 2 + 2 ring; error border `--color-status-error-text` plus a 1px inset (2px total, no layout shift) and a message with a 16 alert icon; disabled 40% on `--color-bg-fill`; read-only `--color-bg-fill` without border, full contrast.
- **Form layout:** one column, 20 between fields, 32 + hairline between groups, shared rows (quantity + unit) gap 12 with a label each, max width `--container-reading`.
- **Validation:** show on blur after the first edit or on submit; once shown, re-check per keystroke and clear when fixed; on submit focus the first invalid field and, with 3+ errors, show an error Banner listing them. Copy says how to fix it. `aria-invalid` + `aria-describedby`; never block paste; right `type`, `inputmode`, `autocomplete`.

#### 8.1.3 Banner

- **Anatomy:** icon 20 (stroke 2.2) in the tone's text color, 12 gap, title (15/600) and body (15/400) 2 apart, action 8 below as a Text link in the tone's color (44 tap), optional 44 ✕ at the top end. Padding 16 to the text, 4 around the ✕.
- **Tones:** info, success, warning, error, using only `--color-status-*-bg` and `-text` (8.6 / 4.7 / 6.5 / 5.6 : 1). Icons info, circle-check, triangle-alert, circle-alert. The words always state the tone; the icon is never the only clue. No brand blue inside a banner.
- **Shape:** inline banners use `--radius-inner`, no border, no shadow. Page-level banners are a full-bleed band under the header, square, content on the page gutter (12 / 40 desktop, 12 / 16 phone). They push the page down.
- **Dismissing:** info and success may have a ✕ (hover: tone text at 10%, `aria-label` "Dismiss"). Warning and error never do; they clear when the cause does.
- **Focus:** the action and ✕ use the shared ring with the gap in the banner's own fill.
- **Error summary:** on submit with 3 or more errors, an error banner above the form: "Fix {n} things to continue.", then one link per invalid field in form order, each moving focus to its field. The banner takes focus (`tabindex="-1"`, `role="alert"`); inline errors stay. With 1 or 2 errors, no banner, focus the first invalid field.
- **Announcing:** present on load: silent. Appears later: `role="status"`; errors `role="alert"`.
- **Limits:** one page-level banner at a time (error wins over offline), one inline banner per form or card. Enters with height + fade over `--duration-base`; reduced motion fades only.
- **Copy:** what happened, then what to do. Short, ends with a full stop, no "Oops", no blame. Offline: "You're offline. Changes will sync when you're back."

#### 8.1.4 Toast

- **Surface:** ink (`--color-text-primary`) with white text (17.2:1), `--radius-surface`, `--shadow-popover`. Ink stands off both sand (15:1) and white (17:1) without relying on the shadow, and matches the floating pill. White would sit at about 1.1:1 on sand.
- **Anatomy:** min 56 tall, 280–480 wide. Optional 24 status disc (`--color-status-*-bg` with a 16 icon in `-text`), text 15/500 (two lines at most), optional action as a 44 pill in white at 12%, Geist 600. No ✕.
- **Variants:** success (check disc), neutral (no disc), error (alert disc). Error only for a quick action that changed nothing; anything left unsaved is a Banner.
- **Placement:** phone and tablet, `bottom: calc(env(safe-area-inset-bottom) + 84px)` (8 + 60 pill + 16), full width minus the 16 gutters up to 480; without the pill, safe area + 16. Desktop, bottom center, 32 from the bottom.
- **Queue:** one visible; the rest wait in order. A newer toast about the same thing replaces the queued one.
- **Timing:** 5 s with an action, 3 s without (`--duration-toast-action` and `--duration-toast`, §6). Pauses on hover, on focus inside it and while the tab is hidden.
- **Motion:** enters rising 16 with a fade over `--duration-slow` and `--ease-out`; leaves dropping 8 with a fade over `--duration-base` and `--ease-standard`. Reduced motion: fade only, over `--duration-base`.
- **Accessibility:** text goes into a `role="status"` region that is always in the DOM. Focus never moves to a toast; its action is reachable by Tab.
- **Lock and accept:** the §6 moments keep their own motion; their words come from a toast that enters after the gesture lands ("Week locked." and "Week planned.", both with Undo).
- **Copy:** past tense, two to five words, a full stop. Reversible actions happen at once and offer Undo instead of asking first.

#### 8.1.5 Menu

- **Surface:** popover, white, `--radius-surface`, padding 8, `--shadow-popover`. Width hugs the longest label, 220 to 320 (account and swap: 280). Max height 320 or the space left minus 16, then it scrolls inside.
- **Placement:** end-aligned to the trigger, 8 below. Flips above near the bottom edge, to start-aligned near the start edge, and keeps 16 from every viewport edge.
- **Keyboard and roles:** the trigger has `aria-haspopup="menu"` and `aria-expanded`. The list is `role="menu"` with `menuitem`, `menuitemcheckbox` or `menuitemradio` rows. Arrow keys move and wrap, Home and End jump, and typing a letter jumps to a row. Enter picks; Tab closes.
- **Closing:** picking a row, Esc or a click outside closes the menu, and focus returns to the trigger. There is no scrim or scroll lock.
- **Destructive rows:** always last, after a divider, with a label. If the action can be undone, it acts at once and a Toast offers Undo; if not, the row opens a destructive Dialog.
- **Motion:** fades in and grows from 96% over `--duration-base` with `--ease-out`, and closes over `--duration-fast`. Reduced motion: fade only.
- **Phone:** short action menus stay popovers. The swap menu and choice lists over 5 rows open as a bottom Sheet with the same rows at 52.

#### 8.1.6 Sheet and Drawer

One component, `Sheet`, with `side="bottom" | "end"`. The parts are the same: a header (title, optional description), a body that is the only thing that scrolls (`overscroll-behavior: contain`), and a sticky footer that gets a hairline only while content sits under it.
- **Bottom (below lg):** `--radius-sheet` on the top corners, `--shadow-sheet`, a `--size-handle` grab bar, and the header is the drag zone. Full width on phone, 480 centered from md. The height hugs the content up to 100dvh − 48. Footer buttons are blocks, the main action first at `lg` with the way out below as `ghost`, and the footer pads for `env(safe-area-inset-bottom)`.
- **End, the Drawer (lg and up):** `--container-sheet` 480 wide, full height, square corners, `--shadow-sheet` cast to the left (−8 0 32). The header has a 44 close icon button and no handle. Footer buttons hug and end-align. The desktop shopping list uses it.
- **Shared:** a `--color-bg-overlay` scrim over everything, native `<dialog>` with `showModal()` (`role="dialog"`, `aria-modal`, `aria-labelledby` on the title), a focus trap, focus returned to the trigger, page scroll lock, and layer 30. One sheet at a time.
- **Ways out:** Esc, the scrim, the footer's ghost button or the close button, and drag-down on a bottom sheet (closes past a third of its height or on a flick). With unsaved input, each of these asks first with a Dialog.
- **Motion:** enters over `--duration-slow` with `--ease-out` and leaves over `--duration-base` with `--ease-standard`. Reduced motion: a fade over `--duration-base`.
- **Breakpoint:** crossing lg while a sheet is open swaps the edge without closing it, and keeps scroll, focus and input.

#### 8.1.7 Dialog

- **Use sparingly.** A Dialog is for a decision (yes or no, or one or two short fields). A Sheet is for a task. Anything that can be undone just happens, with Undo in a Toast.
- **Shape:** `--container-dialog` 520 (max viewport − 32), `--radius-surface`, padding 24, `--shadow-popover`, centered over the scrim on every screen. No close icon.
- **Content:** the title is a question in `title` 24 ("Delete Lentil soup?"), or the task for a form ("Rename recipe"). The body is 16 secondary, one or two sentences. At most two buttons: Cancel and a verb + object ("Delete recipe", never "OK").
- **Footer:** on desktop, md buttons end-aligned with Cancel (`secondary`) first and the verb last. On phone, stacked blocks with the verb first at `lg` and Cancel (`ghost`) below.
- **Destructive:** the entry point on the page is `danger-subtle`. The solid `danger` button appears only inside the dialog, and the role is `alertdialog`.
- **Focus:** starts on the least destructive action: Cancel in a confirm or destructive dialog, the first field in a form. It is trapped, and returns to the trigger on close. Esc and Cancel close; the scrim closes a confirm but not a form with input.
- **Pending:** the verb shows its pending dots. On success the dialog closes and a Toast confirms; on failure it stays open with an inline error.

#### 8.1.8 Card

- **Default:** white, `--radius-surface`, 1px `--color-border-subtle`, padding `--spacing-card-pad` 20 (16 on phone), slots 16 apart. Header slot (eyebrow, `title` 24, one trailing control), body, footer actions (end-aligned, never `brand`).
- **Compact:** padding 16, `headline` 17 title. For dense lists and settings.
- **Current:** a 2px `--color-border-current` ring in place of the hairline. At most one per screen, and it says "Today" in words.
- **Interactive:** the whole card is one link with a chevron and no other controls. Hover: sand-300 edge. Focus: a 2px gap in the ground color, then the ring. Pressed: sand-100 and 0.99 scale.
- **Nesting:** inner radius = outer − padding. A card holding surfaces drops to 10 padding so they land on `--radius-inner` (24 − 10 = 14). Never a card in a card.
- **Elevation:** flat on sand and on white alike. Only today's note on the board is lifted.

### 8.2 Planner and domain

| Component | Variants / states | Status |
|---|---|---|
| Week switcher | one sand pill `‹ 11 – 17 Nov ›` (arrows 40 in a 44 pill, blue dot = this week); away state adds a soft "This week" chip; the label opens the week list (popover on desktop, sheet on phone) | Paper (Layout › app shells, in the page controls row). Current state only; the away state and the week list are not drawn |
| Day note (desktop) | past (sand, dimmed), today (lifted, dish-name header, lock magnet), planned, covered (outlined slots: Office, Eating out), empty slot (dashed "Let Remi choose") | Paper (Day card › Day note · desktop). Redone |
| Day row (phone) | Tonight card; past stack collapsed (two card edges peek above Tonight, "Show 3 past days") and expanded (sand rows with lunch and dinner); upcoming rows with lunch and dinner on two lines (an empty slot is a dashed pill) | Paper (Day card › Day note · phone). Redone |
| Meal slot | idle, hover/focus (white 44 swap button), swapping (ink), covered, empty; preview (AI proposal) still **new** | Paper (Day card › Meal slot & swap). Swap menu uses the shuffle icon, no sparkle |
| Lock control | idle, holding (ring progress), locked (magnet), unlocking; keyboard alternative | **new** |
| Floating action | the round blue button in the floating pill: plan, add recipe, add item | **new** |
| Shopping ticket | in progress (header, progress, item rows with a quantity lane, footer), item row states (default, hover, focus, crossed off, long name), completed (torn stub), empty | Paper (Shopping ticket). A playful edge |
| Recipe card / form | name, type (lunch / dinner), ingredient rows (name, qty, unit) | **new** |
| Schedule editor | 7 days × lunch / dinner context toggles | **new** |

### 8.3 Shell and landing

| Component | Status |
|---|---|
| Header (wordmark + account, white bar; signed out, signed in, auth pages, loading; desktop and phone) | Paper (Design System › Header). Done |
| Account menu (avatar, name and email, Log out) | Paper (Design System › Header). Done |
| Page controls row (week pill, desktop nav pill, Shopping list, main action) | Placed: its own row under the header, drawn in Paper (Design System › Layout). No standalone component yet |
| Floating pill (phone/tablet: ink nav pill + round action) | **new** |
| Fridge-door board (past stack, today note, notes, ticket) | Drawn in Paper (Design System › Layout) app shells. No standalone component yet |
| Landing hero: `mega` headline, tilted card stack, geometric food shapes, primary and secondary CTAs | **new** |
| "How it works" steps (4 tilted cards, one accent each) | **new** |
| Footer | **new** |
| 404 / offline ("This note fell off the fridge.") | **new** |
| PWA install prompt | **new** |

### 8.4 Illustration kit (playful edges only)

The style is flat geometric shapes built from circles, half-circles, rounded squares and triangles, filled in tomato, butter, basil, blue and grapefruit with no outlines. That's Maxima's language, minus the faces, as the brief says no mascots. A starter set:
- Food magnets: tomato, lemon, egg, avocado, leaf
- Notes: sticky note, washi strip
- Objects: ticket, pot with geometric steam
- Clouds of overlapping circles for the background
- A one-shot "done" burst

## 9. Paper build plan

Each step is one Paper session. Screenshot and review it before moving on.

1. **Tokens:** rename and add tokens as in §2–§7, keeping the existing values. Renames: `--background` → `--color-bg-page`, `--brand-solid` → `--color-action`, `--headings` → `--font-display`, `--body` → `--font-text`, `--extra-large` → `--radius-sm` (later remapped: xs → `mark`, sm → `inner`, lg → `surface`, xl → `sheet`, md removed). Repoint the existing artboards to the new names. **Done**: no old names are left; the toast durations were added 2026-11-15.
2. **Foundations:** color ramps with contrast labels, type specimen, spacing, radii, shadows, motion and rotation. **Done** (Design System top rows: Palette · primitives, Schemes A / B / C, Spacing, Radius, Borders & strokes, Elevation, Focus ring, Sizes & hit targets, Layout, Motion, Motion · Moments, Rotation).
3. **Primitives:** buttons, icon buttons, inputs and Field, checkbox, chip, segmented control, badge, banner. **Done**.
4. **Fix the existing planner artboards:** past numerals, the sparkle, SVG `currentColor`, semantic tokens. Apply the icon audit from Design System › Icons:
   - **Button:** retire 18 and stroke 2.4. Icons and the `md` icon-only become 20 at 2.2, `lg` and `xl` icon-only become 24 at 2.2.
   - **Text link:** standalone icons go to 20.
   - **Checkbox:** marks go to 2.75.
   - **Everywhere:** swap hand-drawn glyphs for the Lucide paths.
5. **Overlays and surfaces:** menu, sheet, dialog, drawer, card, divider, page header, toast. **Done** (Design System › Menu, Sheet, Dialog, Drawer, Card, Divider & Page header, Toast). The Day card swap menu and Header account menu now follow Menu (popover shadow, 20 icons).
6. **Domain:** meal slot states, lock control, generate bar, shopping ticket, recipe form, schedule editor. Meal slot (idle, hover, swapping) and the Shopping ticket are drawn; the rest are to do.
7. **Edges:** illustration kit, empty states, landing hero and steps, 404.

## 10. Still open

- Wordmark: lowercase type only, or type plus a magnet dot (Maxima-style figure mark)?
- Who draws the illustration kit: geometric shapes built in Paper (cheap and consistent), or commissioned?
- The landing headline (shortlist in the brief §6).
- Color scheme A / B / C (Paper: Scheme A · Blue on sand, Scheme B · Blue on white, Scheme C · Tomato on sand) is awaiting a choice.
- The desktop nav pill reads Week · Recipes · Settings, but the phone floating pill reads Week · Recipes · Shopping. Pick one set.
- Icon-only secondary buttons (✕, ›): provisional sand-600 edge, because sand-300 is too faint without a label. It may flip to a fill.
- A language switch (English and Spanish URLs exist, no UI to change them). The account menu has room for it.
- Shadow tokens: Elevation lists `--shadow-sheet` (casts up) for sheet and drawer. The Drawer casts it to the left, so decide whether to add `--shadow-drawer`. Dialogs use `--shadow-popover`.
- Paper stores the motion and rotation tokens with a `px` unit (`--press-scale` 0.97px, rotations, durations, `--stagger`; the `--ease-*` values are `cubic-bezier()` strings filed as spacing). They are documentation only, and each description states the real unit. The code step must use unitless, ms and deg.
- The shopping list in the Drawer drops the ticket's tomato magnet and torn edge, since the drawer meets the screen edge. Confirm.
