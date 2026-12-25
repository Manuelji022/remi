# Switching language keeps the reset link

Written before the fix. The checks run on the real stack (see
[REAL-STACK.md](REAL-STACK.md)):

```bash
cd frontend
REAL_STACK_SERVER=build bash e2e/real-stack/run.sh e2e/real-stack/reset-password-language.scenario.js
```

Artifacts: `artifacts/real-stack-reset-password-language-results.json` and its `.png`.

## Ways it could fail

- Switching language on the reset page drops the token, so submitting says the
  link is invalid and the password stays as it was.
- The token survives the switch in one direction only.
- Another page loses the search params it was opened with.
- A page opened without params gets a language link with params or a bare `?`.
