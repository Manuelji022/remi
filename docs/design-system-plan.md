# Remi: design system implementation plan (Paper)

The order for building the design system in the Paper file `Remi`. The values and rules live in `docs/design-system.md`. This file only says **what** to build and **in which order**. Code comes after Paper.

Typography is already done (Bricolage Grotesque + Geist, text scale tokens).

## 1. Foundations (tokens)

| # | Foundation | Holds | Status |
|---|---|---|---|
| 1 | Color palette | Primitive ramps (sand, blue, tomato, butter, basil, grapefruit) and semantic roles (`bg-*`, `text-*`, `action*`, `border-*`, `status-*`) | Tokens done (Design System › Palette · primitives). Scheme A / B / C artboards side by side on the top row, awaiting a choice |
| 2 | Spacing | 4px base scale, named gaps (stack, section, card padding, page gutter) | Done (Design System › Spacing) |
| 3 | Radius | four roles: pill (touch) · surface 24 (read) · inner 14 (nest) · mark 8, plus sheet 32 | Redone (Design System › Radius). Old xs/sm/lg/xl renamed to mark/inner/surface/sheet, md removed. Playful edges limited to ticket, magnet, today note |
| 4 | Borders and strokes | 1px hairline, 2px strong, icon stroke 2.2 (2.75 at 16px) | Done (› Borders & strokes). Inputs use `--radius-mark`; today uses a 2px ring in `--color-border-current` (box-shadow), not a border |
| 5 | Elevation | popover, sheet, note (landing only), overlay scrim, stacking order | Done (Design System › Elevation). Menu and sheet rows use `--radius-inner`. No shadow token type in Paper: values documented on the artboard, color via `color-mix` of ink |
| 6 | Focus ring | color, width, offset | Done (Design System › Focus ring). Drawn as a 2-layer box-shadow: surface gap + ring. Samples use the Button variants, mark-radius inputs and the Tonight card |
| 7 | Sizes and hit targets | 44 hit area, control 44 / control-lg 48 (main action only), chip 32 visible with 44 tap, icons 16 / 20 / 24 / 48, check 22, badge 20, dot 6, handle 36 | Done (Design System › Sizes & hit targets). `--size-*` stored as spacing tokens. Control rows show sm 32 / md 44 / lg 48 / xl 60 |
| 8 | Layout | breakpoints sm 640 / md 768 / lg 1024 / xl 1280, containers (auth 400, sheet 480, dialog 520, reading 640, content 1200), fridge-door shell: header 56 / 88 (white bar, wordmark + account only), floating pill 60, board notes (past stack 120, today 300, note 180, min 144) | Redone (Design System › Layout, direction A "fridge door"). Tonight first (headed by the dish name), week on one board, Shopping list as a button opening a 480 sheet. Shells redrawn (2026-11-13): white header (wordmark + avatar), page controls in their own row below (week pill, nav pill, Shopping list, main action on desktop; week pill on phone) |
| 9 | Motion | durations, easings (standard, expo-out, bounce), stagger, press scale | Done (Design System › Motion and › Motion · Moments, 2026-11-13). Durations ruler, three easing curves with 0–100% strips, press scale, rules, and 4-frame storyboards of Lock, Generate, Accept, Swap, Shop with their reduced-motion fades. All stored as spacing tokens, documentation only, each description stating the real unit: durations and `--stagger` (ms, shown as px), `--ease-standard` / `--ease-out` / `--ease-bounce` (the `cubic-bezier()` string is kept as the value), `--press-scale` (unitless 0.97, shown as px). `--duration-toast` 3000 and `--duration-toast-action` 5000 added 2026-11-15 for the Toast |
| 10 | Rotation | ±1.5° notes, ±4° / ±8° stacks | Done (Design System › Rotation, 2026-11-13). Desktop notes −1.5 / +1 / −1 / +1.5 with today at 0, phone rows at half, the 4-card stack (−8, +4, −4, 0) pivoting on the bottom center, allowed and never lists, upright hit area and focus ring. Added `--rotate-note-phone` 0.75 and `--rotate-stack-wide` 8 (spacing type, degrees, documentation only) |
| 11 | Iconography | Lucide, sizes 16 / 20 / 24 / 48, icons use `currentColor` | Done (Design System › Icons, 2026-11-13). 30 icons in 6 groups; 16 at 2.75, 20 and 24 at 2.2, 48 at 1.5 (3 px drawn). 18 retired. Sparkle, cart, refresh, sun and fridge retired from code. Spec in `design-system.md` §7.1 |
| 12 | Illustration kit | geometric food magnets, notes, ticket, clouds, "done" burst | To do |
| 13 | Logo | wordmark, colors, minimum size, app icon, PWA splash | Open decision |

Components use the semantic color roles only. Testing a color scheme means remapping the roles to different primitives. The components themselves don't change.

## 2. Primitives

**Actions**
1. Button: brand, primary, secondary, soft, danger, danger-subtle, ghost × sm 32 / md 44 / lg 48 / xl 60 × default, hover, pressed, focus, pending, disabled. **Done** (Design System › Button). Secondary is white with a sand-300 edge; tertiary was merged into it (2026-11-13)
2. Icon button: `Button` with `iconOnly`. **Done** (Button › Icon only). The secondary icon-only edge is sand-600, provisional; it may flip to a fill (see `design-system.md` §10)
3. Text link. **Done** (Design System › Text link): inline and standalone × default, hover, pressed, focus, disabled

**Inputs and form**
4. Text input (also number). **Done** (Design System › Input & Field)
5. Select. **Done** (Input & Field), closed state only. The open list is the Menu overlay
6. Textarea. **Done** (Input & Field)
7. Field wrapper: label, hint, error. **Done** (Input & Field): anatomy, 8 states, form layout, validation rules
8. Checkbox, including the shopping strike-through version. **Done** (Design System › Checkbox). The shopping version is the ticket's hand-drawn one (Shopping ticket artboard)
9. Chip / toggle pill. **Done** (Design System › Chip & Segmented control)
10. Segmented control. **Done** (Chip & Segmented control)

**Feedback**
11. Badge. **Done** (Design System › Badge): count (brand, neutral; 20, 1 digit / 2 digits / 99+, in context), status pill (24, optional dot, 4 tones + neutral), square tag (`--radius-mark`)
12. Banner / callout: info, success, warning, error. **Done** (Design System › Banner): inline tones, form error summary, page-level (desktop and phone), action and ✕ states
13. Toast. **Done** (Design System › Toast): ink surface, success / neutral / error, placement on phone and desktop, timing and motion. Uses `--duration-toast` 3000 and `--duration-toast-action` 5000 (in Paper since 2026-11-15)
14. Skeleton and loading dots. **Done** (Design System › Loading): day note, list rows and text block on sand and white, the 3-dot loop, when to use which
15. Empty state. **Done** (Design System › Empty state): anatomy with labelled illustration slots (160 / 120 / 48), full page, in a card, compact; illustrations wait for the kit

**Overlays**
16. Menu / popover. **Done** (Design System › Menu): anatomy, row states (default, hover, focus inside the row, pressed, disabled, destructive), placement (end-aligned 8 below, flip, max 320 and scroll), the account and swap menus rebuilt with 20 icons and the shuffle, rules
17. Bottom sheet. **Done** (Design System › Sheet): anatomy on phone with the safe area, short and tall (scrolling body, stuck footer), 480 centered from md, behaviour rules shared with the Drawer
18. Dialog. **Done** (Design System › Dialog): confirm, destructive (danger-subtle entry, danger only in the dialog, focus on Cancel), form, phone footer, Dialog vs Sheet, rules
19. Drawer. **Done** (Design System › Drawer): the desktop shopping list as a 480 end sheet over the scrim, the breakpoint swap to a bottom sheet, Sheet vs Drawer comparison, rules

**Surfaces and layout**
20. Card: default, compact, current. **Done** (Design System › Card): anatomy, variants on sand and on white, interactive states, the nesting rule (24 − 10 = 14), rules
21. Divider. **Done** (Design System › Divider & Page header): horizontal, inset, vertical, with label, space before lines
22. Page header. **Done** (Design System › Divider & Page header): desktop with eyebrow and with a back link, phone list and detail, rules

**Shell**
23. Header: wordmark + account on a white bar, with the account menu. **Done** (Design System › Header)
23b. Page controls row: week pill, desktop nav pill, Shopping list, main action. Placement decided: its own row under the header (drawn in Design System › Layout). No standalone component yet
24. Floating pill: nav + round action (phone and tablet). Drawn in the Layout phone shell only. Component to do
25. Fridge-door board. Drawn in the Layout shells only. Component to do

## 3. Domain components

1. Week switcher: current, away, mobile *(current state drawn in the Layout shells; away state and week list to do)*
2. Day card: desktop column and mobile row × past, today, future, locked, plus the past-days stack *(redone: Design System › Day card, desktop note and phone rows, past stack collapsed and expanded)*
3. Meal slot: planned, office, eat out, empty, Remi's proposal, swapping *(idle, hover / focus, swapping and the swap menu drawn in Day card › Meal slot & swap; office, eat out and empty shown in the day notes; Remi's proposal to do)*
4. Lock control: idle, holding, locked, unlocking
5. Shopping ticket and item row *(drawn: Design System › Shopping ticket, in progress, item row states, completed and empty)*
6. Recipe card and recipe form
7. Schedule editor
8. Landing blocks: hero card stack, "How it works", footer, 404 / offline

## 4. Build order

| Step | Paper work | Done when |
|---|---|---|
| 1 | **Color palette**: primitive and semantic tokens, a "Foundations · Color" page with ramps, contrast labels, and 3 schemes side by side (A blue on sand, B blue on white, C tomato on sand) | Tokens exist and one scheme is chosen. Tokens **done**; scheme not chosen yet |
| 2 | Spacing, radius, borders, focus ring, elevation, sizes as tokens, plus one reference artboard | Tokens exist and the old `--extra-large` is renamed. **Done** (one artboard each, plus Layout, Motion and Rotation) |
| 3 | Icons: pick the Lucide set, sizes, stroke | Icon sheet artboard. **Done** (Design System › Icons): set, sizes and stroke, color, rules, and an audit of existing artboards to fix (Button, Text link, Checkbox; see `design-system.md` §9 step 4) |
| 4 | Primitives: Button, Icon button, Input / Field, Checkbox | Every variant and state is drawn on tokens only. **Done** (Button, Input & Field, Checkbox, plus Text link). The icon audit from step 3 is being applied to Button, Text link and Checkbox |
| 5 | Primitives: Chip, Segmented control, Badge, Banner, Toast | Same. **Done** (Chip & Segmented control, Badge, Banner, Toast, plus Loading and Empty state; empty-state art waits for the kit) |
| 6 | Overlays and surfaces: Menu, Sheet, Dialog, Drawer, Card, Divider, Page header | Same. **Done** (Menu, Sheet, Dialog, Drawer, Card, Divider & Page header). The Day card swap menu, the Header account menu, Elevation (sheet tile, 36 handle) and the Shopping ticket close icon (20) were aligned to them |
| 7 | Domain: restyle the Week switcher and Day card onto the new tokens, then Meal slot, Lock control, Shopping ticket, Recipe form, Schedule editor | Existing artboards use semantic tokens only |
| 8 | Edges: illustration kit, empty-state art, landing blocks, 404 (motion notes are done in Foundations) | Landing hero and one empty state drawn |

## 5. Rules for every step

- Everything lives on the single **Design System** page in Paper. Foundations sit in two rows above the components: colors (palette and schemes) on the top row, then spacing, radius, borders, elevation and focus ring. Components and domain artboards go below.
- Use only tokens. No raw hex values in components, and SVG icons use `currentColor`.
- Screenshot after each section and check spacing, type, contrast, alignment and fit.
- Text meets WCAG 2.2 AA (see the contrast table in `design-system.md` §2.3), with hit targets of 44 px or more.
- Keep existing artboards working: rename tokens rather than deleting them. Paper updates references on rename, so `--brand-solid` → `--color-action` and `--background` → `--color-bg-page` carried through.
- Paper has no border-width token type, so `--border-*` and `--stroke-*` are stored as spacing tokens. Paper also doesn't render them inside `border` or `stroke-width`, so components use the px values (1, 2, 2.2, 2.75) and the tokens act as documentation until the code step.
- SVG icons: Paper turns `currentColor` into `#000000`, so set the stroke to `var(--color-text-primary)` (or another color token) directly.
- Paper ignores CSS custom properties set on a frame, so a token can't be overridden locally. To compare schemes, duplicate an artboard and restyle it with primitive tokens.
