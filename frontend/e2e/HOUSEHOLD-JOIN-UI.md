# Accepting and declining an invitation (pages) real-stack verification

## Failure cases

Getting there:

- A signed-out visitor who opens the link does not land on it after password and two-factor sign-in, or the server renders the sign-in redirect differently for this route.
- The stored invitation survives opening its page or signing out, and hijacks a later sign-in.
- Something other than a UUID is stored or used as a destination.
- Google sign-in started from that login page does not come back to the invitation.
- The planner shows no notice for a waiting invitation, shows one without any, or the notice does not lead to the invitation.

Answering:

- The page does not warn about the recipes and menus, or counts them wrong; a named household that will be deleted is not mentioned.
- Accepting lands anywhere but the planner, or the planner still shows the old household's menu, the account menu does not name the new household, or the old recipes are gone.
- Someone who shares a household is offered Accept, or gets no way to their household.
- Declining leaves the invitation pending or its notice in the planner.
- Another account sees the invitation instead of the not-available page, or a new account leaving it skips onboarding.
- Joining or sharing a household while the page is open leaves a generic error above the leave-first card.
- A planner tab opened before accepting elsewhere keeps the old week or preview, or saves it over the household's menu.

Signing up from the link (`household-join-signup.scenario.js`):

- "Sign up" or the sign-up code loses the invitation, so the new account lands in onboarding.
- A new account is warned about data it does not have, or accepting does not put it in the household.
- Either page overflows a 375px screen.

## Run

From `frontend/`, run:

```bash
pnpm e2e:real-stack e2e/real-stack/household-join-ui.scenario.js
pnpm e2e:real-stack e2e/real-stack/household-join-signup.scenario.js
```

Invitation and sign-in code emails go to a loopback capture server, as in
[HOUSEHOLD-INVITE.md](HOUSEHOLD-INVITE.md). Google is configured with a
synthetic client and never contacted. Results land in
`e2e/artifacts/real-stack-household-join-ui-results.json`, screenshots in
`e2e/artifacts/household-join/`.
See [real-stack prerequisites](REAL-STACK.md).
