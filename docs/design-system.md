# Remi: design system spec

Status: **agreed direction, not built yet** (2026-11-12). This is the source of truth for the Paper file's "Design System" page. Code comes after Paper.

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
| `white` / `black` | `#FFFFFF` / `#000000` | `black` is kept only for the overlay scrim. Text never uses pure black |

### 2.2 Semantic roles

Components use only these. They map to primitives, which keeps a future dark mode possible.

| Token | Value | Notes |
|---|---|---|
| `--color-bg-page` | sand-50 | Replaces `--background` |
| `--color-bg-surface` | white | Cards, sheets, nav pill |
| `--color-bg-fill` | sand-50 | Icon buttons on white, selected menu row |
| `--color-bg-fill-hover` | sand-100 | |
| `--color-bg-brand-soft` | blue-50 | "Back to this week" button, today tint |
| `--color-bg-overlay` | black at 40% | Sheet and dialog scrim |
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
| sand-200 / sand-300 borders on white | 1.5 or less | Decoration only. Never the only edge of a control |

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
- Wordmark: lowercase "remi" in Bricolage 800, blue-500 on sand. The tomato version is allowed for celebrations and merch.

## 4. Spacing and layout

- Base unit is `--spacing: 4px`. The scale in units is 0, 0.5, 1, 1.5, 2, 3, 4, 5, 6, 8, 10, 12, 16, 24. The 24 step is the landing section gap.
- Semantic: `--spacing-stack-sm` 8 · `stack-md` 16 · `stack-lg` 24 · `section` 48 (app) / 96 (landing) · `card-pad` 20 (mobile 16) · `control-pad-x` 20 · `page-gutter` 16 mobile, 32 tablet, 64 desktop.
- Containers: `--container-auth` 400, `--container-sheet` 480 (sheet on tablet, side drawer on desktop), `--container-dialog` 520, `--container-reading` 640 (single-column pages, tablet week list), `--container-content` 1200.
- Breakpoints (mobile first):
  - Below 768: one column, 16 gutter, bottom nav, sticky action bar, bottom sheets. From `sm` 640 the auth card is no longer full width.
  - `md` 768: the top header replaces the bottom nav, 32 gutter, week list centered at 640.
  - `lg` 1024: 7-column week (`--size-day-col-min` 120, gap 8), 64 gutter, sheets become side drawers.
  - `xl` 1280: content stops at 1200 and centers.
- Shell: `--size-header` 64, `--size-bottom-nav` 64 plus `env(safe-area-inset-bottom)`, `--size-action-bar` 72 above the bottom nav. The scroll area is padded by their height so they never cover content.
- Shopping list on desktop: a 480 drawer from the right over the scrim, **not** a docked sidebar. A docked 360 panel at 1440 leaves each day column about 125 wide. This changes what the brief asked for and is open for review.

## 5. Shape, elevation, rotation

| Token | Value | Use |
|---|---|---|
| `--radius-xs` | 6 | Checkbox, small chip |
| `--radius-sm` | 10 | Inline buttons ("This week"). Replaces the badly named `--extra-large` |
| `--radius-md` | 16 | Mobile cards, inputs, menu rows |
| `--radius-lg` | 20 | Cards, week switcher, popover |
| `--radius-xl` | 28 | Sheets (top corners), dialogs, landing cards |
| `--radius-pill` | 999 | Buttons, icon buttons, nav pill, badges |
| `--border-hairline` / `--border-strong` | 1 / 2 | Dividers / today outline and focus |
| `--shadow-popover` | `0 8px 24px rgb(28 27 23 / 12%), 0 0 0 1px rgb(28 27 23 / 6%)` | Menus |
| `--shadow-sheet` | `0 -8px 32px rgb(28 27 23 / 14%)` | Bottom sheet, drawer |
| `--shadow-note` **edge only** | `0 2px 0 rgb(28 27 23 / 8%)` | Landing paper notes, shopping ticket |
| `--rotate-note` | ±1.5deg | Empty-state and landing notes |
| `--rotate-stack` | ±4deg / ±8deg | Landing card stack (Maxima-style) |

App cards stay at 0° with no shadow.

## 6. Motion

| Token | Value | Use |
|---|---|---|
| `--duration-fast` | 120ms | Hover, press |
| `--duration-base` | 200ms | Menus, tabs |
| `--duration-slow` | 320ms | Sheets, dialogs |
| `--duration-gesture` | 450ms | Magnet *clac*, card swap, ticket tear |
| `--duration-loader` | 1400ms | Loading dots |
| `--ease-standard` | `cubic-bezier(.2, 0, 0, 1)` | Default |
| `--ease-out` | `cubic-bezier(.16, 1, .3, 1)` | Expo-out entrances (Maxima) |
| `--ease-bounce` | `cubic-bezier(.17, .67, .3, 1.33)` | Gestures at the edges only |
| `--stagger` | 40ms | Card-deal cascade when Remi fills the week |
| `--press-scale` | 0.97 | Buttons |

These are the named moments. Under reduced motion, each one becomes a fade lasting `--duration-base`.
- **Lock:** hold for 1 s while a blue ring fills. On completion the magnet snaps down with `bounce`, and the phone vibrates where it can.
- **Generate:** meals deal into the week with `stagger` and `out`. This replaces the gray skeleton.
- **Accept:** the cards settle and a tomato and butter burst of geometric shapes plays once.
- **Swap:** the card flips on its Y axis.
- **Shop:** checking an item draws a strike-through line. Completing the list tears the ticket.

## 7. Sizes

| Token | Value |
|---|---|
| `--size-hit` | 44. Minimum tap area for anything interactive, even when it looks smaller |
| `--size-control` | 44: buttons, inputs, selects, icon buttons, segmented control |
| `--size-control-lg` | 48: the main action only ("Plan next week", sticky action bar), one per screen |
| `--size-chip` | 32 visible. The tap area still extends to 44 |
| `--size-icon-sm` / `-md` / `-lg` / `-xl` | 16 (stroke 2.75) / 20 (2.2) / 24 (2.2) / 48 (empty states, drawn at 3px) |
| `--size-check` | 22 |
| `--size-badge` | 20 |
| `--size-dot` | 6 (the "This week" indicator) |
| `--size-handle` | 36 × 4 (sheet grab bar) |

Shell heights (header, bottom nav, sticky action bar, safe areas) belong to layout, in §4.

A secondary button is a sand fill (`--color-bg-fill`), not a `border-subtle` outline. A faint outline alone doesn't meet the contrast rule in §2.3.

Icon strokes are 2.2 px with round caps, matching Paper. Icons use `currentColor`, never a hex value.

## 8. Components

Status: **Paper** = already drawn in Paper, **fix** = drawn but needs the changes listed, **new** = not drawn yet.

### 8.1 Primitives

| Component | Variants / states | Status |
|---|---|---|
| Button | primary (blue pill, white text), secondary (sand-filled pill, `--color-bg-fill`), soft (blue-50, blue-600 text: "This week"), ghost, destructive (tomato-700); sizes 44 / 48; states default, hover, pressed, focus, disabled, loading; optional leading or trailing icon | **fix**: the "Button sample" is a salmon box with a raw `#` fill. Redo it on tokens |
| Icon button | fill (sand-50 on white), ghost, solid (ink circle: "active swap"); 44 hit area | Paper (in Week switcher and Day card). **fix** SVG strokes to `currentColor` |
| Text link | inline, standalone | **new** |
| Badge / count | brand, neutral | **new** |
| Chip / toggle pill | context (Office, Eat out), `aria-pressed`, disabled | **new** |
| Segmented control | 2–3 options (Menu / Shopping, drawer tabs) | **new** |
| Input / select / textarea | default, focus, error, disabled; with label, hint, error in a Field | **new** |
| Checkbox | shopping item (with strike-through), form | **new** |
| Menu / popover | header label, rows, selected row (sand-50 with a check), footer action | Paper (switch menu). **fix**: drop the ✦ sparkle on "Let Remi choose another". The brief bans AI sparkles, so use a shuffle icon |
| Bottom sheet | handle, title, content, sticky footer | Paper (switch sheet). Check against these tokens |
| Dialog | title, body, actions | **new** |
| Banner / callout | info, success, warning, error; inline or page-level | **new** |
| Toast | short confirmation ("Week locked.") | **new** |
| Empty state | geometric illustration, title, one action | **new**, a playful edge |
| Skeleton / loading dots | | **new**. Used only outside the generate moment |

### 8.2 Planner and domain

| Component | Variants / states | Status |
|---|---|---|
| Week switcher | current, away (with "This week" return), mobile compact | Paper. Swap `--brand-solid` for semantic tokens |
| Day card (desktop column) | past (dimmed), today (blue outline), future, locked | Paper. **fix** past numerals from sand-500 to sand-600 |
| Day row (mobile) | same states, plus collapsed past-days stack | Paper |
| Meal slot | planned, office, eat out, empty, preview (AI proposal), swapping | Paper (planned, office, eat out). **new**: empty and preview |
| Lock control | idle, holding (ring progress), locked (magnet), unlocking; keyboard alternative | **new** |
| Generate bar | sticky mobile action: "Plan next week" | **new** |
| Shopping ticket | item rows with quantity column, checked, progress, completed (torn) | **new**, a playful edge |
| Recipe card / form | name, type (lunch / dinner), ingredient rows (name, qty, unit) | **new** |
| Schedule editor | 7 days × lunch / dinner context toggles | **new** |

### 8.3 Shell and landing

| Component | Status |
|---|---|
| App header (desktop) + floating nav pill (Maxima) | **new** |
| Bottom nav (mobile) | **new** |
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

1. **Tokens:** rename and add tokens as in §2–§7, keeping the existing values. Renames: `--background` → `--color-bg-page`, `--brand-solid` → `--color-action`, `--headings` → `--font-display`, `--body` → `--font-text`, `--extra-large` → `--radius-sm`. Repoint the existing artboards to the new names.
2. **Foundations page:** color ramps with contrast labels, type specimen, spacing, radii, shadows, and motion notes.
3. **Primitives:** buttons, icon buttons, inputs and Field, checkbox, chip, segmented control, badge, banner.
4. **Fix the existing planner artboards:** past numerals, the sparkle, SVG `currentColor`, semantic tokens.
5. **Overlays:** menu, sheet, dialog, toast.
6. **Domain:** meal slot states, lock control, generate bar, shopping ticket, recipe form, schedule editor.
7. **Edges:** illustration kit, empty states, landing hero and steps, 404.

## 10. Still open

- Wordmark: lowercase type only, or type plus a magnet dot (Maxima-style figure mark)?
- Who draws the illustration kit: geometric shapes built in Paper (cheap and consistent), or commissioned?
- The landing headline (shortlist in the brief §6).
