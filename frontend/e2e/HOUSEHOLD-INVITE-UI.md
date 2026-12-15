# Household invitations (page) real-stack verification

## Failure cases

- A personal household shows the invite section.
- The invitation is not sent from the form, the emailed link points at another id or locale, or the success is not announced.
- The pending list misses the new invitation, its expiry or its inviter, or keeps a cancelled one.
- Cancel does not cancel on the server, or leaves the focus on a removed button.
- An invalid address reaches the server.
- A refused invitation shows no copy, the wrong copy or the raw error code, or loses the typed address.
- The section overflows a 375px screen, also with a long address.

## Run

From `frontend/`, run:

```bash
pnpm e2e:real-stack e2e/real-stack/household-invite-ui.scenario.js
```

Invitation email goes to a loopback capture server, as in
[HOUSEHOLD-INVITE.md](HOUSEHOLD-INVITE.md). Results land in
`e2e/artifacts/real-stack-household-invite-ui-results.json`, screenshots in
`e2e/artifacts/household-invite/`.
See [real-stack prerequisites](REAL-STACK.md).
