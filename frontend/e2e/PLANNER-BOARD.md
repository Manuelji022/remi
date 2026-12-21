# Planner board browser checks

Run against a production build on `http://127.0.0.1:3102` with a disposable local database and a signed-in test session. The route checks authentication on the server. Sign in on the local test instance or use the disposable session seeded by the [real-stack helper](REAL-STACK.md). Start a fresh browser session with `--init-script "$PWD/e2e/planner-board.init.js"` (from `frontend/`) and load the signed-in state before opening the planner. Then run the `planner-board` row in [the harness instructions](RESULTS.md#running-the-browser-harnesses).

The fixture leaves authentication intact and substitutes synthetic planner reads, generation, and saves. It controls the browser date to cover midweek displays and a Sunday-to-Monday rollover; no real menu persistence or provider is exercised.

The scenarios cover:

- Opening the schedule from a saved week without generating or saving.
- Keeping a Sunday preview editable and saveable after Monday starts.
- Showing past days on demand, with keyboard support, matching names and controlled elements, and a reset on reload. Past and next weeks and previews show every day.
- Singular and plural labels, Spanish copy, no sideways scrolling, and phone targets of at least 44px.
- The phone-only “Rest of the week” heading after today, and non-overlapping preview swap targets.
- An empty week's decorative outline and a generation skeleton with all seven dates of the target week.
