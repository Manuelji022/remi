# Plan-week segments on phones

Written before the fix. The checks run on the real stack (see
[REAL-STACK.md](REAL-STACK.md)):

```bash
cd frontend
REAL_STACK_SERVER=build bash e2e/real-stack/run.sh e2e/real-stack/plan-week-segments.scenario.js
```

Artifacts: `artifacts/plan-week-segments/` (assertions JSON and Spanish
screenshots at 390, 320 and 1440 wide).

## Ways it could fail

- A segment spills out of its gray track: Safari sized the inline-flex track
  from the icon alone and ignored the 44px flex-basis.
- A phone segment is narrower than 44px, or a desktop one narrower than 90px.
- Lunch tracks differ in width between rows, so the columns stop lining up.
- The page scrolls sideways at 390 or 320.
- A selected Office lunch keeps the white fill that reads like an unselected
  segment; it needs its own color, as home has.

## Not verified

Chromium only: the Safari sizing is checked by fixed segment widths that do not
depend on flex-basis, not on a WebKit engine. Check on an iPhone before merging.
