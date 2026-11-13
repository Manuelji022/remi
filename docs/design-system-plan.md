# Remi: design system implementation plan (Paper)

The order for building the design system in the Paper file `Remi`. The values and rules live in `docs/design-system.md`. This file only says **what** to build and **in which order**. Code comes after Paper.

Typography is already done (Bricolage Grotesque + Geist, text scale tokens).

## 1. Foundations (tokens)

| # | Foundation | Holds | Status |
|---|---|---|---|
| 1 | Color palette | Primitive ramps (sand, blue, tomato, butter, basil, grapefruit) and semantic roles (`bg-*`, `text-*`, `action*`, `border-*`, `status-*`) | Tokens done. Scheme A / B / C on the "Foundations · Color" page, awaiting a choice |
| 2 | Spacing | 4px base scale, named gaps (stack, section, card padding, page gutter) | Done ("Foundations · Space & shape" › Spacing) |
| 3 | Radius | xs 6 · sm 10 · md 16 · lg 20 · xl 28 · pill | Done (› Radius). `--extra-large` renamed to `--radius-sm` |
| 4 | Borders and strokes | 1px hairline, 2px strong, icon stroke 2.2 (2.75 at 16px) | Done (› Borders & strokes) |
| 5 | Elevation | popover, sheet, note (landing only), overlay scrim, stacking order | Done (Design System › Elevation). No shadow token type in Paper: values documented on the artboard, color via `color-mix` of ink |
| 6 | Focus ring | color, width, offset | Done (Design System › Focus ring). Drawn as a 2-layer box-shadow: surface gap + ring |
| 7 | Sizes and hit targets | 44 hit area, control 44 / control-lg 48 (main action only), chip 32 visible with 44 tap, icons 16 / 20 / 24 / 48, check 22, badge 20, dot 6, handle 36 | Done (Design System › Sizes & hit targets). `--size-*` stored as spacing tokens |
| 8 | Layout | breakpoints sm 640 / md 768 / lg 1024 / xl 1280, containers (auth 400, sheet 480, dialog 520, reading 640, content 1200), shell (header 64, bottom nav 64, action bar 72, safe areas), day column min 120 | Done (Design System › Layout). Shopping list is a 480 drawer on desktop, not docked (open decision vs. brief) |
| 9 | Motion | durations, easings (standard, expo-out, bounce), stagger, press scale | To do |
| 10 | Rotation | ±1.5° notes, ±4° / ±8° stacks | To do |
| 11 | Iconography | Lucide, sizes 16 / 20 / 24, icons use `currentColor` | To do |
| 12 | Illustration kit | geometric food magnets, notes, ticket, clouds, "done" burst | To do |
| 13 | Logo | wordmark, colors, minimum size, app icon, PWA splash | Open decision |

Components use the semantic color roles only. Testing a color scheme means remapping the roles to different primitives. The components themselves don't change.

## 2. Primitives

**Actions**
1. Button: primary, secondary, soft, ghost, destructive × 44 / 48 × default, hover, pressed, focus, disabled, loading
2. Icon button: fill, ghost, solid
3. Text link

**Inputs and form**
4. Text input (also number)
5. Select
6. Textarea
7. Field wrapper: label, hint, error
8. Checkbox, including the shopping strike-through version
9. Chip / toggle pill
10. Segmented control

**Feedback**
11. Badge
12. Banner / callout: info, success, warning, error
13. Toast
14. Skeleton and loading dots
15. Empty state

**Overlays**
16. Menu / popover
17. Bottom sheet
18. Dialog
19. Drawer

**Surfaces and layout**
20. Card: default, compact, current
21. Divider
22. Page header

**Shell**
23. App header with floating nav pill
24. Bottom nav
25. Sticky action bar

## 3. Domain components

1. Week switcher: current, away, mobile *(exists, needs token update)*
2. Day card: desktop column and mobile row × past, today, future, locked, plus the past-days stack *(exists, needs fixes)*
3. Meal slot: planned, office, eat out, empty, Remi's proposal, swapping
4. Lock control: idle, holding, locked, unlocking
5. Shopping ticket and item row
6. Recipe card and recipe form
7. Schedule editor
8. Landing blocks: hero card stack, "How it works", footer, 404 / offline

## 4. Build order

| Step | Paper work | Done when |
|---|---|---|
| 1 | **Color palette**: primitive and semantic tokens, a "Foundations · Color" page with ramps, contrast labels, and 3 schemes side by side (A blue on sand, B blue on white, C tomato on sand) | Tokens exist and one scheme is chosen |
| 2 | Spacing, radius, borders, focus ring, elevation, sizes as tokens, plus one reference artboard | Tokens exist and the old `--extra-large` is renamed |
| 3 | Icons: pick the Lucide set, sizes, stroke | Icon sheet artboard |
| 4 | Primitives: Button, Icon button, Input / Field, Checkbox | Every variant and state is drawn on tokens only |
| 5 | Primitives: Chip, Segmented control, Badge, Banner, Toast | Same |
| 6 | Overlays: Menu, Bottom sheet, Dialog, Drawer | Same |
| 7 | Domain: restyle the Week switcher and Day card onto the new tokens, then Meal slot, Lock control, Shopping ticket, Recipe form, Schedule editor | Existing artboards use semantic tokens only |
| 8 | Edges: motion notes, illustration kit, empty states, landing blocks, 404 | Landing hero and one empty state drawn |

## 5. Rules for every step

- Everything lives on the single **Design System** page in Paper. Foundations sit in two rows above the components: colors (palette and schemes) on the top row, then spacing, radius, borders, elevation and focus ring. Components and domain artboards go below.

- Use only tokens. No raw hex values in components, and SVG icons use `currentColor`.
- Screenshot after each section and check spacing, type, contrast, alignment and fit.
- Text meets WCAG 2.2 AA (see the contrast table in `design-system.md` §2.3), with hit targets of 44 px or more.
- Keep existing artboards working: rename tokens rather than deleting them. Paper updates references on rename, so `--brand-solid` → `--color-action` and `--background` → `--color-bg-page` carried through.
- Paper has no border-width token type, so `--border-*` and `--stroke-*` are stored as spacing tokens. Paper also doesn't render them inside `border` or `stroke-width`, so components use the px values (1, 2, 2.2, 2.75) and the tokens act as documentation until the code step.
- SVG icons: Paper turns `currentColor` into `#000000`, so set the stroke to `var(--color-text-primary)` (or another color token) directly.
- Paper ignores CSS custom properties set on a frame, so a token can't be overridden locally. To compare schemes, duplicate an artboard and restyle it with primitive tokens.
