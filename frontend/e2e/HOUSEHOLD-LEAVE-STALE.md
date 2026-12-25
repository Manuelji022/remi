# Leaving a household from an outdated tab

Written before the fix. The checks run on the real stack (see
[REAL-STACK.md](REAL-STACK.md)):

```bash
cd frontend
REAL_STACK_SERVER=build bash e2e/real-stack/run.sh e2e/real-stack/household-leave-stale.scenario.js
```

Artifacts: `artifacts/real-stack-household-leave-stale-results.json` and its `.png`.

## Ways it could fail

- A tab still showing household A leaves household B, where its user now is.
- The page keeps showing A, or reports an error although the user is out of A.
- Leaving the household on screen stops working.
