# Planner details that broke under an unusual order of events

Written before the fix. The checks run on the real stack (see
[REAL-STACK.md](REAL-STACK.md)):

```bash
cd frontend
bash e2e/real-stack/run.sh e2e/real-stack/planner-recovery.scenario.js
```

The scenario runs every check and then lists the ones that failed. The past-days
check needs a day already past, so it is skipped on Mondays.

## Ways it could fail

- "Generate another" after the week has turned, then "Review schedule and retry",
  throws away the preview on screen, and cancelling does not bring it back.
- The recipes of one meal are listed in another order than in the preview:
  "Pizza 10" before "Pizza 2".
- Opening and closing past days quickly drops the transition of the second move.
- The planner section points its label at an element that does not exist.
