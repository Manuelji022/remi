# A sign-out that fails says so

Written before the fix. The checks run on the real stack (see
[REAL-STACK.md](REAL-STACK.md)):

```bash
cd frontend
REAL_STACK_SERVER=build bash e2e/real-stack/run.sh e2e/real-stack/sign-out-failure.scenario.js
```

Artifacts: `artifacts/real-stack-sign-out-failure-results.json` and its `.png`.

## Ways it could fail

- With the server unreachable, "Log out" does nothing visible and the user
  believes they are signed out.
- A server error on sign-out is just as silent.
- The message is in the wrong language.
- A failed sign-out leaves the page, or a later working one no longer signs out
  or shows the error.

The server error is a real one: the scenario uses up the production rate limit, so
this needs `REAL_STACK_SERVER=build`.
