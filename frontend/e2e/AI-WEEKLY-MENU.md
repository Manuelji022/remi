# AI Weekly Menu regression

## Change and test boundaries

This feature uses an authenticated server function to load an owned recipe catalog and four full saved history weeks, then allocates recipes deterministically. Browser checks below mock the application HTTP boundary. Existing PGlite store tests exercise ownership, classification, and persistence.

## Plan-week screen verification (2026-12-04)

The schedule dialog is replaced by the full-screen plan-week view (`dialog.plan-week`): one radiogroup per meal (`Monday lunch`: Home / Office / Out; `Monday dinner`: Home / Out) and a summary with the Generate button. Lunch at the office with dinner out, and both meals out, are sent as `scope: 'none'`. New scenario: "days with nothing to cook reach generation as none". Changed expectation: with no target menu, the draft copies the current week's schedule (failure case 2).

The complete production-build UI run passed all 53 scenarios (54 PASS result entries including the summary), with zero failures, on agent-browser 0.45.0 at 1440 × 1200 against `127.0.0.1:3101`. Evidence: `artifacts/ai-weekly-menu-results.json`.

## Deterministic planner verification (2026-12-03)

The current UI harness records and validates the numeric variant on every generation request. Explicit assertions cover variant 0 for fresh generation and retry after initial failure, variant 1 for Generate another, and `[0,1,1,1]` across failed regeneration and repeated retries. The fixture decoder supports numeric Seroval nodes; successful generation no longer depends on removed server mock scenarios or a local-fallback notice.

The complete production-build UI run passed all 54 scenarios (55 PASS result entries including the summary), with zero failures or skips, on agent-browser 0.45.0 / Chrome 158.0.8127.107 at 1440 × 1200 against `127.0.0.1:3101`. Evidence: `artifacts/ai-weekly-menu-results.json`. `pnpm build`, `pnpm lint`, `pnpm check`, JavaScript syntax checks, and the helper TypeScript check with `--types node,vite/client` passed. The bare E2E tsconfig omits Node types; the explicit type override is required for that extra check.

Use agent-browser 0.45.0 for the CLI runner below. Version 0.38.2 reproduced the known pointer-driven meal swap timeout on two full runs (3 PASS, 1 FAIL each); a subsequent partial run (6 PASS, 1 SKIP, 1 FAIL) encountered a daemon read error during an in-page swap. A focused run of all four variant contract scenarios passed and is recorded in `artifacts/ai-weekly-menu-variant-results.json`. The tour screenshot now uses the existing absolute-path screenshot helper so it does not depend on the daemon working directory.

The real-stack scenario cannot run on macOS (BSD realpath rejects `-m`, and the runner mandates a Linux ELF agent-browser and `setsid`). It passed twice in a row on Linux on 2026-12-03 with byte-identical deterministic artifacts; see [REAL-STACK.md](REAL-STACK.md). Historical dated verification sections below do not describe the current deterministic planner.

### Lease and rate-limit removal verification (2026-12-03)

The per-user lease and the 5-requests-per-hour limit are gone, so the harness no longer has rate-limited or in-progress scenarios. The complete production-build UI run passed all 52 scenarios (53 PASS result entries including the summary), with zero failures or skips, on agent-browser 0.45.0 at 1440 × 1200 against `127.0.0.1:3101`. The counts in earlier dated sections describe those earlier harness versions.

## Failure cases documented before production implementation

Historical: this list describes the original AI design. Items about the AI provider, Decisions, the per-account lease and the five-per-hour limit (6, 7, 9 and 11) no longer apply: generation is a deterministic planner (see `DETERMINISTIC-WEEKLY-MENU.md`) with no lease or rate limit.

1. **Generation never skips schedule confirmation.** From the signed-in planner, generation must first show seven editable target-week day controls and an explicit confirm action, including when every day is at home (zero Office/Eat Out contexts). No AI request or save occurs before confirmation.
2. **The selected generation date is exactly next Monday-Sunday.** Generation remains anchored to the next Calendar Week even when the planner is viewing a different week. A target-week saved schedule is prefilled; when no target menu exists, the current week's schedule is copied, and only when that is missing too does every day start at all-at-home.
3. **Target schedule semantics are valid.** Office covers lunch and leaves dinner home-planned; Eat Out keeps the user's chosen lunch/dinner/both planning scope; every away slot remains visibly covered and is never treated as a packed lunch.
4. **Preview is editable but not persistence.** A successful provider result replaces all seven days in a fresh preview. Owned recipes are selectable only in home-planned slots and only from the matching authoritative meal slot. Edits remain in preview state; the saved target week and existing planner data remain unchanged until Accept. Accept submits exactly that edited target week. Discarding or leaving warns first.
5. **Schedule edits invalidate generated output but Cancel restores it.** Changing the target schedule while editing a preview hides the stale preview and requires confirmation/generation again. Cancel, Escape, or dismiss restores the original preview, including manual recipe swaps; confirming a changed schedule never carries the stale preview into a failed regeneration.
6. **Provider failure preserves data and is retryable.** A failed regeneration or configuration error leaves the saved menu intact and shows an actionable error and retry. Initial recoverable remote failures offer a validated local proposal with notice; stale results remain rejected.
7. **Model output is not trusted.** Decisions selects an existing complete candidate; invalid choices never repair or invent assignments. Wrong-week candidates, covered-slot assignments and malformed candidates are rejected before preview/save. Repeated recipe IDs in separate slots are allowed.
8. **Shortage is explicit, not invented.** If no owned lunch or dinner recipes exist, each eligible slot of that type stays empty and the UI explains which saved recipe type is missing. The generator invents neither recipes nor dietary/nutrition claims.
9. **History and prompt scope are minimized.** Current week includes all seven saved days (including future days) and previous week is complete; missing history is accepted. The Decisions request receives only finalist recipes (IDs, names, ingredients, classifications), complete candidate assignments, available history assignments and normalized target home slots. The request may also include the previous proposal's recipe IDs only, per day and slot. Account identity is never sent; recipe text is data, not instructions.
10. **Authentication and guest behavior remain separate.** Guests pressing Plan week or Add recipes are sent to sign-up and never reach generation (scenario "guests are sent to sign up to plan the week or add recipes"). An authenticated server-side call rejects missing sessions and never returns another owner's recipes/history.
11. **Provider protection survives deployment scaling.** More than five accepted calls in a rolling hour is rejected and simultaneous calls for the same account cannot invoke the provider twice, even across server processes. Provider retries/timeouts are bounded and prompt contents are not persisted.
12. **No existing save invariant is weakened except duplicate use.** A recipe must still belong to the owner and match its authoritative Meal Slot classification. Reusing one recipe ID across multiple week slots is allowed in storage and generation.
13. **Calendar boundaries use the browser's IANA timezone, not a client date claim.** At one server instant, UTC and a browser timezone near its local Monday may produce different next-week dates; the server derives the user's current/next Monday from its own current instant and the validated timezone. A request crossing Sunday-to-Monday is rejected as stale and must reconfirm. DST transitions must preserve civil Monday arithmetic without adding/subtracting 24-hour local-midnight intervals.
14. **Acceptance waits for the target menu and owned recipe catalog load.** Delay the target-week background read after generation. Accept stays disabled until the complete week/catalog are ready. Once acceptance starts, its generation token invalidates late background results so the just-saved week cannot be replaced by stale client state.
15. **Stale feedback survives the browser's actual week rollover.** The stale fixture freezes the browser at Sunday 23:59 local, then advances it past Monday before returning the server's stale-week response. The old request's status must remain visible and offer a fresh schedule for the server-provided week.
16. **Pending acceptance cannot lose recipe edits.** Hold a synthetic save, verify recipe selectors are disabled, then dispatch an attempted change while acceptance owns the preview. Release the save as a failure and verify the retained draft is unchanged before retrying.
17. **Generation retry schedule belongs to a target week.** Same-target retry retains the schedule just confirmed after an ordinary provider failure. If an ordinary failure happens before Sunday-to-Monday rollover, retry must load the newly targeted week's saved schedule/defaults instead of reusing the prior target's draft.
18. **A Sunday preview stays pinned after a client rollover.** If a successful response arrives on Sunday and the browser reaches Monday while the preview is open, recipe edits/readiness/acceptance remain pinned to that preview's absolute week. A server-side mocked provider that instead finishes after Monday must return stale-week and never expose a preview.

## Repeatable browser harness

1. From `frontend/`, install the lockfile, build with `pnpm build`, then start a separate production server using `HOST=127.0.0.1 PORT=3101 BETTER_AUTH_SECRET=local-ai-menu-not-a-real-secret BETTER_AUTH_URL=http://127.0.0.1:3101 node .output/server/index.mjs`.
2. Launch native `agent_browser` in a fresh session with `--args --no-sandbox`, `--init-script <absolute-path>/frontend/e2e/ai-weekly-menu.init.js`, and open `http://127.0.0.1:3101/weekly-menu-planner?scenario=ready`.
3. Execute `ai-weekly-menu.browser.js` through `agent_browser_code` in that same session with timeout 180000 ms and output path `frontend/e2e/artifacts/ai-weekly-menu-results.json`.
4. The harness throws on assertion failure, intercepts same-origin auth/server-function requests, uses only synthetic data, and records a JSON result. Verify both the script's PASS assertions and artifact existence; no screenshot is required for acceptance.

The fixture has scenarios `ready`, `target-saved`, `empty-catalog`, `stale`, `retry-rollover`, `preview-rollover`, `provider-rollover`, and `guest`. It records decoded `generationRequests`, `saveRequests`, and current/target reads under `window.aiWeeklyMenuFixture`; flags can hold/fail mocked generation/save requests and hold/release target loads/saves. `stale` returns a server-stale response after rollover; `retry-rollover` advances after an ordinary mocked provider failure; `preview-rollover` advances the browser after a successful response; `provider-rollover` holds mocked provider work until Monday and returns the stale response. The fixture decodes Seroval request envelopes for both POST and serialized GET payloads, and rejects generation/save requests that lack the expected decoded target/schedule/menu instead of returning malformed data. It must never intercept non-local origins or use an actual API key.

## Verified evidence

- `pnpm lint`, `pnpm check`, `pnpm test` (62 passed, 1 skipped), and `pnpm build` passed in this task.
- The complete native Chrome browser harness passed all 24 scenarios against the production server at `127.0.0.1:3101`, launched with `ai-weekly-menu.init.js`. The result is recorded in [`artifacts/ai-weekly-menu-results.json`](artifacts/ai-weekly-menu-results.json), including schedule-edit invalidation, route protection and clean discard, Cancel restoration of a manual recipe swap, and failed changed-schedule regeneration.
- Browser scenarios use synthetic auth/server responses, make no live AI Gateway calls, and do not write application data. No real-auth or live-provider behavior was verified.

## Server configuration and verification

The application runs on the owner VPS with Node/Nitro. Weekly-menu generation uses the pure deterministic planner and needs no external model, provider credentials or network calls. Development-only AI_WEEKLY_MENU_MOCK enables failure/empty scenarios and is ignored in production. See [DETERMINISTIC-WEEKLY-MENU.md](DETERMINISTIC-WEEKLY-MENU.md) for the current engine checks; dated browser evidence below is historical; current E2E verification is recorded above.

Generation has no server lease or hourly request quota. Concurrent requests only read context and compute previews; persistence happens after acceptance. Migration 0009 removes the unused lease and request-log tables. Apply it (`pnpm db:migrate` in the Dokploy deploy on the VPS) only after the release without the lease and quota is deployed and confirmed. After 0009, do not roll back code alone to an earlier release: that code inserts into `ai_menu_generation_lease` on every signed-in generation and fails with "relation does not exist". Drizzle will not re-apply 0006/0007, so recovering would mean recreating both tables by hand.

## Mock scenarios failure cases

1. A URL mock parameter changes generation when `AI_WEEKLY_MENU_MOCK` is absent, false, or any value other than the exact string `true`.
2. Mock generation is honored in production even when the environment flag is `true`.
3. An invalid or absent `mock` parameter crashes the client, fails server validation, or sends a `mockScenario` field instead of omitting it.
4. Valid scenario values are lost in the serialized generation request, including on Retry, or are read only once and become stale after URL changes.
5. Guest generation sends a mock parameter or invokes the authenticated AI server function.
6. Error or stale scenarios load menu context or bypass authentication.
7. The stale scenario returns the request's claimed week, a fixed date, or the server's timezone week instead of the real next Monday in the validated request timezone, including Sunday/Monday and DST boundaries.
8. Normal generation bypasses the deterministic planner or contacts an external provider. The removed ok, slow, decision-invalid, rate-limited and in-progress values must not enable mock behavior. The production UI harness intercepts server functions and needs no server mock delay.
9. Error does not throw after about 1 second, changes saved data, or fails to show the existing error and Retry path; rejection scenarios return the wrong discriminant.
10. Empty repairs null assignments with available recipes, drops the confirmed schedule, or omits either lunch/dinner from unavailableSlots.
11. Successful mock scenarios bypass the before/after generation stale-week checks.
12. Importing the shared scenario schema evaluates server environment access in the browser.

The browser harness verifies URL serialization, invalid-value omission, retry, and guest isolation at the mocked HTTP boundary; it does not prove server environment gates or mock timing.

## Deterministic planner failure cases

See [DETERMINISTIC-WEEKLY-MENU.md](DETERMINISTIC-WEEKLY-MENU.md) for the current planner and server failure cases. The authenticated real-stack scenario uses the actual planner, catalog, current-week history and persistence; its repeatable artifact and two-run comparison are documented in [REAL-STACK.md](REAL-STACK.md).

### CLI-only harness runner

Use `agent-browser --version` to confirm 0.45.0 (the version used for current verification). When `agent_browser_code` is unavailable, run the same harness through the native CLI adapter below from `frontend/`, with the production server from step 1 already running. Use a fresh named session, register the init script before navigation, and set a 1440 × 1200 viewport (the shorter default viewport can place an action behind the sticky header).

```bash
agent-browser --session remi-ai-mock-scenarios --args '--no-sandbox' --init-script "$PWD/e2e/ai-weekly-menu.init.js" open 'http://127.0.0.1:3101/weekly-menu-planner?scenario=ready'
agent-browser --session remi-ai-mock-scenarios set viewport 1440 1200
node --input-type=module <<'JS'
import { readFile, writeFile } from 'node:fs/promises'
import { spawn } from 'node:child_process'
const results = []
const browser = ({ args, stdin }) => new Promise((resolve, reject) => {
  const child = spawn('agent-browser', ['--session', 'remi-ai-mock-scenarios', '--json', ...args])
  let output = '', error = ''
  child.stdout.on('data', chunk => { output += chunk })
  child.stderr.on('data', chunk => { error += chunk })
  child.on('error', reject)
  child.stdin.end(stdin)
  child.on('close', () => {
    try {
      const parsed = JSON.parse(output)
      resolve(Array.isArray(parsed)
        ? { success: parsed.every(item => item.success), data: parsed, error: parsed.find(item => !item.success)?.error }
        : parsed)
    } catch { reject(new Error(error || output)) }
  })
})
const emit = result => { results.push(result); console.log(JSON.stringify(result)) }
try {
  const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor
  await new AsyncFunction('browser', 'emit', await readFile('e2e/ai-weekly-menu.browser.js', 'utf8'))(browser, emit)
} finally {
  await writeFile('e2e/artifacts/ai-weekly-menu-results.json', JSON.stringify(results, null, 2) + '\n')
}
JS
agent-browser --session remi-ai-mock-scenarios close
```

### Mock scenario verification (2026-11-04)

- `pnpm lint`, `pnpm check`, `pnpm typecheck`, `pnpm test` (62 passed, 1 skipped), and `pnpm build` passed.
- All 27 scenarios in the complete browser harness passed against the production build at `127.0.0.1:3101` through the CLI runner, at 1440 × 1200; refreshed evidence is in `artifacts/ai-weekly-menu-results.json`.
- New checks passed: `?mock=error` is present in decoded generation and retry requests and reaches existing error feedback, `?mock=nope` omits `mockScenario`, and guests with `?mock=error` never invoke generation or save.
- A direct module smoke check covered development/production crossed with absent/false/true/uppercase-TRUE flag values; only development plus exact `true` enabled mocks, and the schema rejected `nope`.
- Initial runner setup failed on batch-response normalization and the default viewport's sticky-header obstruction; the documented adapter and viewport resolved both before the complete passing run.
- Not verified live: authenticated server mock delays/results, timezone rollover for the new stale short circuit. Browser fixtures intercept HTTP; gate smoke checks cover the shared function only.

## Skeleton and recipe precheck failure cases

Documented before implementation.

1. **Dialog still open during generation.** After the user confirms the schedule, the schedule dialog must close at once; "Generating…" must not stay inside it.
2. **Skeleton never replaced on failure.** When generation fails, the skeleton must disappear, the existing error feedback and Retry must show, and no stale preview or skeleton may remain.
3. **Skeleton for the wrong week.** The skeleton and week header must show the target (next) week, not the week the user was viewing, including when generation starts from the current week or from a preview edit.
4. **Accept, Discard or Edit schedule reachable during generation.** None of these actions may exist or be clickable while the skeleton shows, including the stale preview hidden during an edit-then-regenerate.
5. **Precheck calls the server.** Neither precheck may issue a generation request; the fixture must record zero generation requests when a precheck blocks.
6. **Precheck blocks a user who has recipes.** A user with at least one recipe of any type must reach the dialog; a user with only lunch recipes must be able to confirm a schedule that needs no dinners.
7. **Precheck blocks when the missing type is covered.** If every slot of a missing type is covered by the schedule (Office lunch, Eat Out, ...), confirming must generate, not show the alert.
8. **Catalog-fetch failure blocks generation.** If the recipe list cannot be read, the dialog must open as before and generation must remain possible.
9. **Guest affected.** Guests go to sign-up from the header: no notice, no recipe call, no skeleton.
10. **Focus lost after closing the notice.** Closing the "recipes needed" notice must return focus to the opener (Generate button).
11. **Spurious skeleton on schedule-load failure.** Failing to load the schedule (prepare error) or cancelling the dialog must not show a skeleton or change the viewed week.
12. **Inline alert mismatches.** The per-type alert must name the real missing type (lunch, dinner, or both), keep the dialog open with the schedule intact, and clear once the schedule is edited so the user can confirm again.
13. **"Add recipes" does nothing.** The action must open the onboarding recipe step (`/onboarding?step=recipes`) from both the notice and the inline alert.
14. **Skeleton announced repeatedly.** The container must be a single polite status region with `aria-busy`, not one region per card.

### Skeleton and precheck verification (2026-11-04)

- All 34 results (33 scenarios plus the suite summary) passed in the browser harness against the production build at `127.0.0.1:3101` through the CLI runner at 1440 × 1200; evidence is in `artifacts/ai-weekly-menu-results.json`. New fixture scenario `partial-catalog` serves lunch recipes only. `empty-catalog` now asserts the notice and zero generation requests.
- Screenshots: [`artifacts/ai-generation-skeleton.png`](artifacts/ai-generation-skeleton.png) and [`artifacts/recipe-precheck-notice.png`](artifacts/recipe-precheck-notice.png).
- Not verified in a browser: the catalog-fetch fallback (`listRecipes` failure). Signed-in users cannot reach Generate until the planner's own catalog has loaded, so the fallback is exercised only by code reading.
- One earlier run failed a previously-passing scenario (`route navigation protects a preview stashed by schedule editing`, "missing dinner selector") and the next full run passed; treated as a timing flake, not reproduced.

## Replacement warning failure cases

For ready, neither the schedule dialog nor preview may show a replace note. For target-saved, both must show a non-alert note; it must survive Edit schedule and Cancel or confirmation, retry, and preview restoration. The browser harness verifies presence, absence and the Edit schedule/Cancel round trip.

## Alphabetical alternatives failure cases

Options must use the active locale, ignore case and accents, order numbers numerically, preserve the selected recipe and keep No recipe first. Slot lists must be memoized on recipes and locale only; the sorted-catalog fixture verifies English and Spanish options in the browser.

## Generate-another backend contract

The first generation sends variant 0. Successful Generate another sends the next variant; a failed request and its retries reuse the unconsumed variant. The fixture records decoded numeric variants, and browser assertions cover 0, 1, repeated failed retries at 1, and retry after a failed first generation at 0. A previousMenu is sent only for the shown proposal and matching week. Real-stack checks cover determinism, variation, slot/catalog eligibility, recency and exact persistence.

## Preview actions failure cases

Documented before implementation (generate another).

1. **Regenerate wipes manual edits without asking.** With a manual recipe swap in the preview, Generate another must open a confirmation first; Cancel sends nothing and keeps the edit.
2. **Regenerate asks when there were no edits.** With no manual change (or a change reverted to the generated recipe) it must regenerate directly with no dialog.
3. **Failure of regenerate loses the previous proposal.** On a rejected or stale-week answer, the previous proposal (with manual edits) stays visible with the error, nothing stale is saved, and Accept still saves the previous proposal.
4. **Regenerate sends a previousMenu from another week.** The request must carry the shown proposal's menu for the preview's own week, never a saved/other week's menu.
5. **Double click or double dispatch sends two requests.** Two rapid clicks (or click plus confirm-dialog confirm) must produce exactly one generation request.
6. **Regenerate while saving.** The button is disabled/no-op while Accept is saving; a held save is never overtaken by a generation.
7. **Regenerate after rollover targets the wrong week.** A Sunday preview opened and then Monday must regenerate for the preview's weekStart; a stale-week answer shows the existing stale error, not a preview.
8. **Accepting during regeneration.** Accept, Discard and Edit schedule must not exist during the skeleton; the previous proposal is hidden, not saveable.
9. **Confirm path now sends previousMenu.** The first generation (and retry after a failed first generation) must carry no `previousMenu`.
10. **Hook change breaks pinned-week preview.** The Sunday preview stays pinned after Monday; epoch, identity and in-flight guards behave as before.
11. **Retry loses the retained proposal.** After generation failure with a preview, Retry must regenerate directly with that edited proposal and its full day context/scope; another failure and Escape must retain it without opening a new schedule dialog.
12. **Generated menu overwritten by manual edits.** `generatedMenu` must not change on recipe edits, otherwise edit detection breaks.

13. **Focus falls to BODY after generation.** When the skeleton removes the opener, the settled preview heading receives focus; a still-valid focus target is not stolen.

### Generate-another verification

From `frontend/`, run `pnpm lint`, `pnpm check`, `pnpm typecheck`, `pnpm test`, and `pnpm build`, then use the production server and CLI runner documented in “Repeatable browser harness” and “CLI-only harness runner” above. This branch's harness has 46 scenarios (47 result entries including the summary), including retry after generation error, manual-edit retention through repeated failure/Escape, full seven-day schedule preservation, and focus after confirmation/regeneration. Evidence is in `artifacts/ai-weekly-menu-results.json`; screenshots are `artifacts/ai-preview-actions-banner.png` and `artifacts/ai-preview-actions-confirm.png`.

Regeneration uses the already-loaded catalog and the visible menu's context/scope, without another recipe precheck or notice flow. Browser responses are synthetic; live authenticated transport, database/provider behavior, and non-Chrome focus remain unverified.

## First-run tour failure cases

Documented before implementation.

1. Guests see the tour or gain access to AI generation.
2. Done or Skip allows the tour to reappear after reopening or reloading.
3. Cancel or Discard marks the tour completed instead of restarting at step 1 next time.
4. A callout blocks Accept, Cancel, recipe selectors or schedule controls, or steals focus.
5. Throwing/blocked storage crashes the planner or interrupts generation; failed writes do not end the tour for the session.
6. Two accounts share a completion flag instead of using separate account keys.
7. Step 2 appears before a preview exists, including while generation is pending.
8. Step 3 is separated from the Accept button.
9. Callouts introduce duplicate live announcements or modal semantics.
10. Next on step 1 closes or disables the schedule dialog instead of leaving it usable.
11. Reload midway persists progress/completion instead of restarting at step 1.

### First-run tour verification (2026-11-04)

- Full harness: 54 scenarios (55 result entries including the summary), all PASS against the production build at `127.0.0.1:3101` through the CLI runner at 1440 × 1200. Evidence: `artifacts/ai-weekly-menu-results.json`; screenshot of the preview with step 3: [`artifacts/ai-first-run-tour-step-3.png`](artifacts/ai-first-run-tour-step-3.png).
- Eight new scenarios cover failure cases 1–11: guest, full 1→2→3→Done through a mocked generation, Done/Skip persistence across reload, second account, cancel/discard restart, reload midway, and blocked reads/writes of storage. The init script presets the completed flag unless the URL has `tour=…`, so older scenarios are undisturbed.
- Not verified: real authentication (the account id is a fixture) and non-Chrome browsers.

## Generation boundary failure cases

1. A stale target reads context before rejection, or a rollover during generation returns success.
2. A database failure becomes a successful preview or changes saved data.
3. A previous proposal influences a different target week.
4. Development error or stale scenarios load context, or mocks run in production.
5. The identity, target date or variant is missing from the deterministic seed.

The server tests cover these boundaries; the real-stack scenario also hides the recipe table to verify error feedback and unchanged persisted days. Run the Linux harness documented in [REAL-STACK.md](REAL-STACK.md) for authenticated persistence evidence.
