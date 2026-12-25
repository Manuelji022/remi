# Sign-in email delivery failures

Written before the fix. The checks run on the real stack (see
[REAL-STACK.md](REAL-STACK.md)) with a local stand-in for the email provider:

```bash
cd frontend
REAL_STACK_SERVER=build bash e2e/real-stack/run.sh e2e/real-stack/auth-email-delivery.scenario.js
```

Artifacts: `artifacts/real-stack-auth-email-delivery-results.json` and its `.png`.

## Ways it could fail

- The provider rejects the login code and the code page says nothing.
- The error stays after a resend that works.
- The resent code does not sign the person in.
- A rejected password-reset email leaves no trace in the server log.
- The reset response differs between a known and an unknown address, which
  would reveal who has an account.
