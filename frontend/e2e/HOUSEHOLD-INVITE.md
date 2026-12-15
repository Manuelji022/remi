# Household invitations (sending side) real-stack verification

## Failure cases (written before implementation)

- A personal household can invite (must be 409 `household_not_created`).
- The email is stored or matched with its original case or spaces; a non-email is accepted.
- A member (including the caller) can be invited (must be 409 `already_member`).
- Re-inviting an address leaves the previous link usable.
- No email is sent, it goes to the wrong address, links to the wrong id or locale, or names the wrong inviter or household.
- A household or inviter name containing HTML is injected into the email.
- A failed send leaves a pending invitation that reports success.
- A failed re-invite cancels the link that already worked, or the cleanup overwrites an invitation answered during the send.
- An unverified inviter can send (must be 403 `email_not_verified`).
- A long inviter name, or bidirectional and zero-width characters in either name, reach the email.
- Members plus pending invitations can exceed 8 (must be 409 `household_full`), or an expired one is listed or counted.
- More than 10 invitations per household in 24 hours are sent (must be 429 `invitation_rate_limited`), or cancelling and re-inviting resets the count.
- Another household can list or cancel an invitation (must be 404 `invitation_not_found`).
- The plugin's client `/api/auth/organization/*` routes accept a request.

## Run

From `frontend/`, run:

```bash
pnpm e2e:real-stack e2e/real-stack/household-invite.scenario.js
```

Email goes to a loopback capture server inside the scenario: for the household
invitation scenarios only, `run.sh` points the Resend SDK at it
(`RESEND_BASE_URL`) with a synthetic key and sender, so nothing leaves the
machine. Results land in
`e2e/artifacts/real-stack-household-invite-results.json`.
See [real-stack prerequisites](REAL-STACK.md).
