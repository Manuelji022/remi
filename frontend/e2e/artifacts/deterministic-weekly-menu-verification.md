# T1c verification — 2026-12-03

Updated the real-stack weekly-menu scenario to use the deterministic planner, seed fixed catalog/history IDs, verify repeated variant-0 output, variant-1 variation, covered-slot/catalog eligibility, recency, manual edits without another request, and exact database persistence. Removed the Decisions transport assertions and six obsolete Decisions artifacts. Updated the UI fixture to decode numeric Seroval fields and assert variant values; made its tour screenshot use the existing absolute-path helper.

Only `frontend/e2e/**` was edited by this worker. No commit, push or PR was made. Existing changes from other work in this worktree were preserved.

## Results

- Production build: PASS (`pnpm build`).
- Full UI harness: **54 scenarios PASS, 0 FAIL, 0 SKIP**, plus one PASS suite summary, against `127.0.0.1:3101` at 1440 × 1200 with agent-browser **0.45.0**, Chrome 158.0.8127.107, the production build and `ai-weekly-menu.init.js`.
- Focused variant run: **4 scenarios PASS**, plus one PASS suite summary; assertions cover initial 0, another 1, failed retries `[0,1,1,1]`, and failed-first-generation retries at 0.
- `pnpm lint`: PASS, no warnings.
- `pnpm check`: PASS.
- `node --check` for both UI scripts, the real-stack scenario and request observer: PASS.
- `bash -n e2e/real-stack/run.sh`: PASS.
- `pnpm exec tsc --project e2e/real-stack/tsconfig.json --noEmit --types node,vite/client`: PASS. The bare E2E tsconfig omits Node types and failed with missing Node globals; the explicit override supplies them without changing project configuration.
- `git diff --check`: PASS.
- Four unrelated tracked screenshots overwritten by the UI harness were restored: the first-run tour, preview actions banner, preview confirmation and alphabetical alternatives.

The 0.38.2 CLI reproduced the known pointer-driven meal swap timeout on two full runs (3 PASS, 1 FAIL each). A partial run with that scenario explicitly skipped then produced 6 PASS, 1 SKIP and 1 FAIL due to an agent-browser daemon read error during an in-page swap. All these scenarios subsequently passed in the full 0.45.0 run; no product bug was identified or changed. An earlier setup run exposed the fixture's missing numeric decoder support, which was fixed before these results; the first 0.45.0 run exposed the relative tour screenshot path, which was fixed before the final complete run.

## Artifacts

- `frontend/e2e/artifacts/ai-weekly-menu-results.json`: final complete passing run, 55 PASS entries.
- `frontend/e2e/artifacts/ai-weekly-menu-variant-results.json`: focused variant run, 5 PASS entries; summary explicitly scopes it to four scenarios.
- `frontend/e2e/artifacts/deterministic-weekly-menu-results.json`: **NOT PRODUCED / BLOCKED**, pending Linux execution.

## Linux follow-up — 2026-12-03

The blocked real-stack verification below has since run on Linux. Three harness defects were fixed: preview days were matched to saved rows by visible label (now by `data-day` index); the history fixture seeded only Monday of the saved current week, which the app rejects as unreadable (now all seven days); and the second fresh flow waited for "Regenerate menu" while viewing the unsaved next week (now "Generate menu"). Two consecutive runs then passed with byte-identical `deterministic-weekly-menu-results.json` (SHA-256 `54fd0f69b06b2a9ddb5354119ef965ad83341c7701360468b4d5603d99f141f7`), using agent-browser 0.45.0. Both cleanup checks passed. The text below is the original macOS report.

## Linux execution still required

Both requested invocations of `pnpm e2e:real-stack e2e/real-stack/ai-weekly-menu.scenario.js` were attempted on macOS and exited 1 before setup: `realpath: illegal option -- m`, `FAIL real-stack runner at line 8`. Docker Desktop was started, but this runner also requires native Linux ELF agent-browser and `setsid`. The coordinator instructed this worker to preserve isolation and report this as blocked; no authorized Linux host was available. No real-stack assertions, new database persistence evidence, deterministic artifact, `shasum` equality or `cmp` equality were verified. Existing tracked real-stack artifacts are historical, not evidence for this change.

From `frontend/` on Linux, with the prerequisites in `REAL-STACK.md` installed and `REAL_STACK_BROWSER_BIN` pointing to native ELF agent-browser:

```bash
pnpm e2e:real-stack e2e/real-stack/ai-weekly-menu.scenario.js
cp e2e/artifacts/deterministic-weekly-menu-results.json /tmp/deterministic-weekly-menu-first.json
pnpm e2e:real-stack e2e/real-stack/ai-weekly-menu.scenario.js
shasum /tmp/deterministic-weekly-menu-first.json e2e/artifacts/deterministic-weekly-menu-results.json
cmp /tmp/deterministic-weekly-menu-first.json e2e/artifacts/deterministic-weekly-menu-results.json
```

The full UI runner is documented in `AI-WEEKLY-MENU.md`; use agent-browser 0.45.0. The main unit suite, main application typecheck, real login/OTP flow and non-Chrome browsers were not run in this task.

## Requested diff stat

`git diff --stat -- frontend/e2e` at completion (includes pre-existing worktree changes; ordinary git diff omits untracked files):

```text
 frontend/e2e/AI-WEEKLY-MENU.md                     |  87 ++----
 frontend/e2e/REAL-STACK.md                         |  35 ++-
 frontend/e2e/WEEKLY-MENU-DECISIONS.md              |  95 -------
 frontend/e2e/ai-generation-guard.postgres.ts       |   4 +-
 frontend/e2e/ai-weekly-menu.browser.js             |   9 +-
 frontend/e2e/ai-weekly-menu.init.js                |   5 +
 frontend/e2e/artifacts/ai-weekly-menu-results.json | 301 +++++++++++++++++----
 .../weekly-menu-decisions-results-accepted.png     | Bin 69589 -> 0 bytes
 ...kly-menu-decisions-results-failure-recovery.png | Bin 138099 -> 0 bytes
 ...eekly-menu-decisions-results-local-fallback.png | Bin 138370 -> 0 bytes
 .../weekly-menu-decisions-results-manual.png       | Bin 126005 -> 0 bytes
 .../weekly-menu-decisions-results-preview.png      | Bin 126055 -> 0 bytes
 .../artifacts/weekly-menu-decisions-results.json   | 111 --------
 frontend/e2e/real-stack/ai-weekly-menu.scenario.js | 301 +++++++--------------
 frontend/e2e/real-stack/helper.ts                  |  60 ++--
 frontend/e2e/real-stack/run.sh                     |   3 +-
 16 files changed, 429 insertions(+), 582 deletions(-)
```

Untracked files also present: the existing `DETERMINISTIC-WEEKLY-MENU.md` updated in this task; new `real-stack/observe-generation.init.js`; the three diagnostic/focused JSON artifacts listed above; and this report. The initial worktree already included the deleted Decisions document, guard harness edits, and changes to the helper, runner and two E2E documents.
