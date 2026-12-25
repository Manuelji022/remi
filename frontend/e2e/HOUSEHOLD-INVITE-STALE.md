# Inviting from an outdated tab

Written before the fix. The checks run on the real stack (see
[REAL-STACK.md](REAL-STACK.md)):

```bash
cd frontend
REAL_STACK_SERVER=build bash e2e/real-stack/run.sh e2e/real-stack/household-invite-stale.scenario.js
```

Artifacts: `artifacts/real-stack-household-invite-stale-results.json` and its `.png`.

## Ways it could fail

- A tab still showing household A invites someone into household B, where its
  user now is, and emails them.
- The page keeps showing A, or nothing says the invitation was not sent.
- The same after the user left A without joining another household.
- Inviting from the household on screen stops working.
