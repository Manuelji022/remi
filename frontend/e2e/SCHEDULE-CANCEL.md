# Cancelling while the recipes are being checked

Written before the fix. The checks run on the real stack (see
[REAL-STACK.md](REAL-STACK.md)):

```bash
cd frontend
REAL_STACK_SERVER=build bash e2e/real-stack/run.sh e2e/real-stack/schedule-cancel.scenario.js
```

Artifacts: `artifacts/real-stack-schedule-cancel-results.json` and its `.png`.

The check only reaches the server when the week's recipes are not loaded, so the
scenario holds those reads in the page and releases the check when it chooses.

## Ways it could fail

- Cancelling during the check still generates and replaces the preview.
- Cancelling and opening the days again during the check generates from the
  cancelled confirmation and closes the new one.
- Changing a day during the check generates from the days as they were.
- Confirming with nothing changed during the check no longer generates.
