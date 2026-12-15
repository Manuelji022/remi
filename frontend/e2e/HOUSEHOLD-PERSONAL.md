# Personal household real-stack verification

## Failure cases

- A user created before the household migration finishes without a membership, or the backfill assigns the wrong name, kind, slug, or owner role.
- A new password account reaches the sign-in flow without a personal household, provisioning assigns the wrong name, kind, slug, or owner role, or signing in creates or replaces its membership.
- The database accepts a second membership for the same user in a different household.
- The organization plugin exposes its reads or mutations when the auth URL is origin-only or ends in `/api/auth/`.
- Interrupting the first migration leaves a truncated journal in the checkout.

## Run

Run from `frontend/`. The results and cleanup evidence land in `e2e/artifacts/real-stack-household-personal-results.json`. [Real-stack prerequisites](REAL-STACK.md)

```bash
pnpm e2e:real-stack e2e/real-stack/household-personal.scenario.js
REAL_STACK_AUTH_URL_WITH_PATH=1 pnpm e2e:real-stack e2e/real-stack/household-personal.scenario.js e2e/artifacts/real-stack-household-personal-auth-path-results.json
```
