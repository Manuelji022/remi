# "Try again" reloads the page that failed

Written before the fix. The checks run on the real stack (see
[REAL-STACK.md](REAL-STACK.md)):

```bash
cd frontend
REAL_STACK_SERVER=build bash e2e/real-stack/run.sh e2e/real-stack/route-error-retry.scenario.js
```

Artifacts: `artifacts/real-stack-route-error-retry-results.json` and its `.png`.

## Ways it could fail

- After a failed navigation, "Try again" shows the same error without asking
  the server again, even once the server is reachable.
- "Try again" while the server is still unreachable leaves the error page or
  shows a blank one.
- A page that failed on the server's first render cannot be retried.
