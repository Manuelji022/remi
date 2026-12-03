# Deterministic weekly menu failure modes (before implementation)

Planner failures and catching scenarios:

- Time, randomness, catalog order or mutation changes output: repeat identical inputs, reverse catalog, freeze/snapshot inputs, compare serialized results.
- Covered/outside slots receive recipes or schedule metadata changes: office/eat-out and single-scope schedules compared with the schedule template.
- Wrong-slot, deleted or duplicate recipes leak into results: mixed eligibility, duplicate IDs, unknown history/proposal IDs.
- Empty pools crash, silently omit shortages, or report unneeded shortages: empty catalog and a lunch-only schedule with no dinners.
- Single recipe crashes or leaves eligible slots empty: singleton repeated across the week.
- Unnecessary repeats, crowded repeats or lunch/dinner collisions: ample pool, two-recipe rotation, dual-slot pools and asymmetric scarcity.
- History outweighs uniqueness or same-day separation; decay or occurrence counts are wrong: controlled current/older history with fresh alternatives and repeated occurrences.
- Proposal similarity overrides higher priorities or identical regeneration occurs despite alternatives: slot comparisons and a one-slot history-constrained proposal.
- Variant never affects a tied choice: enumerate seeds with equally preferred alternatives.
- Scarce-slot allocation consumes dual-slot recipes unnecessarily: lunch-only plus dual-slot recipes with asymmetric pool sizes.

Search-quality failures and catching scenarios:

The allocation is a local search, chosen for readability over exact optimality. Filling forced repeats one meal at a time could use some recipes more often than needed (one lunch-only, two dinner-only and one dual-slot recipe with dinner-only weekdays), and replacing one recipe or swapping two could not rename a whole rotation, which left recently eaten recipes repeated more than necessary (lunch-only r0 and r2, dinner-only r1, r0 eaten last Sunday). An evenly matched start and a relabel move cover these, each with a test across 20 variants. Accepted residual risk, measured against exhaustive optima with throwaway scripts that are not committed: of 900 small contexts 124 results were not optimal (115 on repeat spacing, 6 on history, 3 on proposal similarity, none on duplicate count or same-day pairs), and of 897 small contexts matching the review's distribution 59 were not, all on spacing. Over 9,565 generated contexts there were no hard-constraint violations, no catalog-order dependence and no avoidable identical proposal. With 200 recipes, 14 slots, four weeks of history and a previous proposal, 50 runs took a median of about 7 ms and at most about 9 ms.

Server failures and catching scenarios:

- Stale requests read data or a rollover returns success: stale checks before context loading and after guarded generation.
- Quota/lease failures are swallowed or guard is bypassed: limit/in-progress errors and one guarded invocation.
- Context I/O runs under the lease: loader asserts guard inactive.
- Authentication/database failures become previews: rejected requests and propagated errors.
- Mock scenarios execute in production or with flag disabled: gate matrix; development empty/error/failure shortcuts.
- Seed ignores identity, target date or variant; invalid variants pass validation: planner spy plus schema bounds, omitted variant defaults to zero at call site.
- Wrong-week proposals influence generation: matching and mismatched previousMenu.
- History loads only two weeks or sequentially: verify four newest-first reads alongside catalog loading.

## Repeatable verification

Backend checks: from frontend run `pnpm exec vitest run src/features/weekly-menu`, `pnpm lint`, `pnpm check`, and `pnpm typecheck`.

Browser/real-stack E2E: follow [AI-WEEKLY-MENU.md](AI-WEEKLY-MENU.md) and [REAL-STACK.md](REAL-STACK.md). The real-stack scenario exercises identical fresh variant-0 flows, variant-1 regeneration, covered slots, owned recipe/slot eligibility, current-week history avoidance, no extra generation on manual edit, and exact visible-menu persistence. Its stable artifact is `artifacts/deterministic-weekly-menu-results.json`; run twice and compare with shasum and cmp as documented.

Observed on 2026-12-03: production build passed. The real-stack scenario passed twice in a row on Linux with agent-browser 0.45.0 and produced byte-identical `deterministic-weekly-menu-results.json` files; both cleanup checks passed (details in [REAL-STACK.md](REAL-STACK.md)). Preview days are matched to saved rows by the card's `data-day` index, not by its visible label. The production-build UI harness passed 54 scenarios (55 PASS result entries, zero failures or skips) using agent-browser 0.45.0. Its artifact is `artifacts/ai-weekly-menu-results.json`; the four variant contract scenarios also passed in a focused run (`artifacts/ai-weekly-menu-variant-results.json`). Lint, formatting, JavaScript syntax checks, and the helper TypeScript check with explicit Node/Vite types passed. Older CLI failures and the exact runner are recorded in AI-WEEKLY-MENU.md.
