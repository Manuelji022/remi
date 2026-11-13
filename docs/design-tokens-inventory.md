# Remi: inventory of tokens and primitives

Audit of `frontend/src` (2026-11-10). It lists what the app needs from a design system, what exists today as a placeholder (Apple-like grays and blue, in `shared/styles/tokens.css`), and where the code bypasses it. Target direction: `docs/website-initial-brief.md` ("La puerta de la nevera").

## 1. Surfaces that consume the system

| Area | Files | Blocks |
|---|---|---|
| App shell | `app/layout/*`, `app/styles.css` | Sticky header (logo, nav, auth/user), footer, skip link, 404, route error, `main` container |
| Landing | `features/home` | Hero, eyebrow, actions, preview card (day + meals), feature grid, icon tile |
| Auth (5 pages) | `features/auth` | Card, form, field, input, inline error/success, switch/forgot links |
| Planner | `features/weekly-menu/pages`, `components` | Hero + week nav, week pill, "current week" label, tabs (menu/shopping), day card, meal slot, context badges, feedback banner, shopping list, empty state, first-run tour callout |
| AI flow | `components/Ai*`, `*Dialog`, `ScheduleEditor` | Preview banner, preview menu, skeleton, loading dots, schedule dialog, discard dialog, recipes-needed dialog, shortage note |
| Week lock | `WeekLockButton` | Hold-to-confirm ring, track, progress, sr-only status |
| Preferences drawer | `preferences-panel/*` | Drawer, overlay, header, tablist, section, day card, pills, recipe form, ingredient rows, recipe card, chips, footer |

## 2. Token layers

The file already has two layers: raw primitives, and semantic tokens that components may use. Keep that. The rest of this document says what each layer must hold.

### 2.1 Color

**Primitives needed:** a neutral ramp (cream → ink), plus one ramp per accent in the brief (tomato, butter, basil, magnet-blue, grapefruit), each with a base and a darker text-safe step. Today: 7 grays, blue 50/500/600/700, one red, one green, and four ink/white alpha values.

**Semantic roles in use:**

| Group | Tokens in use | Notes |
|---|---|---|
| Surface | `bg-page`, `bg-surface`, `bg-fill`, `bg-fill-hover`, `bg-selected-soft`, `bg-bar` (translucent header), `bg-overlay`, `bg-disabled` | Add per-accent soft surfaces for notes and sections |
| Text | `text-primary`, `text-secondary`, `text-disabled`, `accent-text`, `on-accent`, `destructive`, `success-text` | `destructive` is defined but only used on icon hover |
| Accent | `accent-solid` + `-hover` + `-pressed` | One accent only today. Brief assigns meaning by color (tomato = action, blue = locked/safe, basil = done/shopping, butter = notes) |
| Border | `border-subtle` (decoration), `border-control` (inputs, 3:1), `border-hairline` (shadow ring) | |
| Focus | `focus-ring-color` | |
| Status | success text only | Missing: error surface/text, warning, info. `.auth-error` is a gray box today |
| Special | `theme-color` | Duplicated as a hex in `routes/__root.tsx` (`THEME_COLOR`) and must be kept in sync by hand. `manifest.json` also needs `theme_color` and `background_color` |

**Contrast contract:** `shared/styles/contrast.test.ts` reads hex values straight out of `tokens.css` by name (`--gray-900`, `--blue-500`...). Renaming primitives means updating that test, and it should gain pairs for every new accent-on-surface combination.

### 2.2 Typography

- Families: one stack now (`-apple-system, ..., Inter`). Brief wants a display face plus a text face, optionally a handwritten accent. `public/` already ships `BricolageGrotesque-VariableFont...woff2` and `Jersey25-Regular.woff2`, which are not wired in. Self-hosted `@font-face` blocks live in `tokens.css` and are repeated three times for the `-apple-system` / `BlinkMacSystemFont` aliasing. That hack goes away with a named brand font.
- Weights: 400 / 600 / 700.
- Roles in use (size, line-height, tracking): large title 34, title 22, headline 17, body 17, callout 15, caption 13. Needed: a display size above 34 for hero and landing, and a handwritten accent role.
- Letter-spacing tokens: `-0.02em`, `-0.01em`, `0`. The brief wants tighter display tracking.
- Utility: `--numeric: tabular-nums` (week pill, quantities, shopping list).
- Heading mapping is done by element selector in `controls.css`, plus a list of classes that borrow the h1 look (`.home-title`, `.panel-header h2`, `.planner-shopping-tab h2`). That list should become a role class or token.

### 2.3 Spacing and layout

- One `--space-unit` (4px) with a scale 0, ½, 1, 2, 3, 4, 5, 6, 8, plus `space-11` (44px, a hit target mislabeled as spacing).
- Semantic: stack gaps (xs/sm/md/lg), inline gaps (xs/base/lg), card padding (normal/compact), control padding (inline, inline-tight, block), page padding (fluid `clamp` with `vw` slopes), auth padding, empty-state padding, section gaps, skip-link offset.
- Containers: `content-max` 1200, `auth-max` 400, `drawer-width` 480, `header-height` 64, `day-col-min` 144, ingredient columns (`qty` 80, `unit` 120), `measure` 32em.
- Breakpoints: sm 640, md 768, lg 1024, xl 1280, written as literals in media queries (only `48rem` is used; the others are unused). Container query at 28rem for the drawer.
- Brief additions: safe-area insets, a bottom nav height, a sticky bottom action bar, a sidebar width for the desktop shopping panel.

### 2.4 Shape

- Radii: 6 (check, link), 12 (control, segment track), 16 (card), pill. Derived: segment thumb and nav link (concentric, `track − pad`). Brief wants 16–32 on cards, so add 24 and 32.
- Border widths: 1 and 2.
- Rotation for notes (±1–2°) does not exist yet. Needs a token pair.

### 2.5 Elevation

- Shadows: `shadow-card` (hairline + ambient + direct), `shadow-raised` (drawer, dialogs), `shadow-thumb` (selected segment). Header blur: `bar-filter`.
- Z-index: header 10, overlay 20, drawer 30. The skip link reuses `z-drawer`. Native `<dialog>` uses the top layer, so no z-index there.
- Brief adds: "paper" note shadow, magnet shadow.

### 2.6 Motion

- Durations: 120, 200, 320, 1400 (loader). Easings: standard, out. Press scale 0.98.
- All collapse to 0 under `prefers-reduced-motion`.
- Brief adds: bounce easing `cubic-bezier(0.17, 0.67, 0.3, 1.33)`, a 150–450 ms band, stagger delay for the card-deal cascade, and named choreographies (lock, generate, accept, swap, strike-through).

### 2.7 Sizes and hit targets

`hit-min` 44, `control-height` 44, `segment-thumb-height` 36, icons 16 / 20 / 48, `check-size` 20, `badge-min` 24, `loader-dot` 8, `progress` 96×4. These are WCAG 2.2 AA targets and should survive the rebrand.

## 3. Component primitives to build

Today the primitives folder has only `Dialog` and 14 icons. Everything else is a global CSS class. Classes by usage in TSX: `btn` 38, `btn-secondary` 22, `btn-primary` 16, `text-link` 10, `auth-field` 8, `planner-feedback` 7, `empty-state` 6, `icon-btn` 5.

| Primitive | Variants and states seen | Today |
|---|---|---|
| Button | primary, secondary, text-link, icon (default, filled, destructive); hover, active, disabled, press scale; full-width in auth, flex in footers | `.btn*`, `.icon-btn*`, `.text-link` |
| Pill / toggle chip | context pill, scope pill, `aria-pressed`, disabled-pressed | `.panel-context-pill`, `.panel-scope-pill` (duplicated rules) |
| Segmented control / tabs | main tabs and drawer tabs; track, thumb, active | `.main-tab`/`.tab-btn` and `.panel-tablist`/`.panel-tab-btn` (two copies of the same thing) |
| Badge | numeric count, context badge | `.badge`, `.planner-btn-badge`, `.day-context-badge`, `.panel-day-badge` |
| Chip | ingredient chip, "current week" label | separate classes |
| Input / select | text, number, select; placeholder, error, focus, disabled | rules keyed by feature class (`.auth-field input`, `.panel-recipe-form input`) instead of an `Input` |
| Field | label + control + hint + error | `.auth-field`, `.panel-field`, ingredient name/qty/unit fields (three variants) |
| Checkbox | shopping item, pill-check | native, with strike-through on checked |
| Card / surface | card, compact card, raised, bordered-start (shortage) | repeated declaration (`bg-surface`, `radius-card`, `shadow-card`) in at least 8 places |
| Dialog | centered modal (schedule, discard, recipes-needed), drawer | `Dialog` wrapper plus two near-identical dialog rules |
| Drawer | overlay, panel, header, tablist, scroll content, footer | `panel-*` |
| Banner / callout | feedback, AI preview banner, first-run tour, shortage note, auth error/success | five different treatments, tour is unstyled by tokens |
| Empty state | icon, heading, copy | `.empty-state` |
| Page header | title + actions, eyebrow, kicker | `.planner-hero`, `.home-*`, `.panel-kicker` |
| Progress / hold ring | week lock | custom SVG, raw values |
| Skeleton, loading dots | shimmer, pulse | have reduced-motion fallbacks |
| Layout | Stack, Inline, Grid (day grid, feature grid), Container (`main`, header wrapper, footer inner) | patterns repeated in CSS |
| Nav | header link (current page), logo with accent span, skip link | `header-*` |
| Icon | 14 SVG icons, sizes 16/20/48 | `components/primitives/icons`, plus `lucide-react` is a dependency |
| Visually hidden | `.week-lock-status` | one-off |

Domain blocks built on those primitives: DayCard + MealSlot (planned, unplanned, weekend), WeekNav, ShoppingList item, RecipeCard, RecipeForm with ingredient rows, ScheduleEditor, AiMenuPreview, WeekLockButton, TourCallout.

New pieces implied by the brief: note card (paper, rotation), magnet, washi tape, ticket (shopping, "out"), hand-drawn strike-through, bottom nav, sticky bottom action bar, PWA install prompt, 404 and offline screens.

## 4. Where the code bypasses the tokens

The file header says `tokens.css` is "the only file allowed to hold raw values". These break that:

| Location | Raw value | Should be |
|---|---|---|
| `routes/__root.tsx:15` | `THEME_COLOR = '#F5F5F7'` | Generated from the `theme-color` token or a shared constant |
| `weekly-menu-planner.css` dialog backdrop | `rgb(24 31 28 / 58%)` (a green-tinted black, unlike `bg-overlay`) | `bg-overlay` |
| same, dialog sizing | `58rem`, `32rem`, `2rem`, `92dvh` | dialog-width tokens |
| same, `.planner-tour*` (outside `@layer`) | `1rem`, `0.35rem`, `0.5rem`, `0.75rem`, `1px` | spacing, radius, border tokens, and move into a layer |
| `week-lock-button.css` (outside `@layer`) | `0.5rem`, `0.4rem`, `1rem`, `2rem`, `2.5rem`, `1px`, `3px`, `currentColor` stroke | spacing, radius, icon size, focus tokens, and move into a layer |
| `ai-menu-skeleton.css` | `1.25rem`, `1.4s ease-in-out` | size token, `duration-loader`, `ease-standard` |
| `WeekLockButton.tsx:45` | inline `animationDuration` from `HOLD_DURATION_MS` | a CSS custom property fed by the constant |
| `planner-ai-preview-kicker` | `!important` | fix specificity instead |
| `controls.css` | `.home-title`, `.panel-header h2` etc. listed inside shared rules | role classes |
| Media queries | `48rem` written in 5 files | no CSS variable support in media queries, so keep the comment convention or move to a PostCSS/custom-media step |
| `space-11` | a 44px size named like a spacing step | move to the size scale |
| `--gray-*` naming | names hard-code hue and value, and the contrast test reads them by name | rename with the palette change and update the test together |

## 5. Gaps against the brief

1. Palette: cream base, ink `#2B2A26`, five accents with fixed meanings, and AA-safe text variants (white on tomato or basil probably fails).
2. Fonts: wire Bricolage Grotesque (display) and pick a text face; decide on a handwriting accent (Jersey 25 is in `public/` but is a pixel font, probably a leftover).
3. Radius range up to 32, rotation tokens, paper and magnet shadows.
4. Bounce easing and choreography tokens.
5. Status colors (error, warning, info) so auth and planner messages stop sharing one gray box.
6. Mobile shell tokens: safe-area insets, bottom nav, sticky action bar.
7. Dark mode is out of scope, but the brief asks for tokens that allow it later. The semantic layer already supports that; it only needs the primitives to stay out of component CSS.

### Decisions already made in the design session

> Superseded in part by `docs/design-system.md` (2026-11-12): blue `#2668FD` is now the brand and action color, the ground is sand `#F3EFE0`, the text face is Geist, and there is no handwritten font.

The earlier "Website-initial-brief" session approved the "fridge door" concept and produced an artifact canvas (mood board, mobile landing, planner, shopping list: https://claude.ai/artifact/1Ls6zHgee9GhHiw7Ym9HLM). Concrete values from it, to use instead of the brief's "to explore" items:

- Fonts: Bricolage Grotesque (headlines), DM Sans (UI), Caveat (handwritten notes only). This replaces the Inter/SF stack and the stray Jersey 25 file.
- Button accent: darker tomato `#D93A17` so white text passes AA. The vivid tomato `#FF5A36` stays for illustration only, so the system needs two tomato steps with different jobs.
- Palette from the brief: cream `#FBF5E8`, ink `#2B2A26`, butter `#FFC93C`, basil `#6CC46A`, magnet blue `#3A7BFD`, grapefruit `#FFC7C2`. Contrast still unchecked for these.
- Planner states shown in the mockup need tokens: past days dimmed, "today" highlight, office / eating-out as paper notes, lock ring in butter, magnet in blue.
- Shopping list: ticket surface, progress bar, hand-drawn strike-through, "ticket torn" completion state.
- Not designed yet: desktop layouts, the AI-generation cascade, auth screens, recipes and the preferences drawer.

## 6. Suggested order

1. Fix the leaks in section 4 (no visual change).
2. Collapse duplicates: tabs, pills, badges, card surface, dialog.
3. Swap primitive values (palette, fonts, radii) with the contrast test updated first.
4. Add the missing tokens from section 5.
5. Extract components into `components/primitives/` as each page is redesigned.
