# Joining and leaving a household real-stack verification

## Failure cases (written before implementation)

Reading:

- Another user's invitation can be read, accepted or declined, or is distinguishable from a missing one (must be 404 `invitation_not_found`).
- An unverified email can read or accept.
- Expired, cancelled, declined or accepted invitations are listed or can be accepted.
- The counts of recipes to move and menus to discard are wrong.

Accepting:

- Recipes are lost, duplicated or lose their author; the invitee's menus survive; the household's menus or recipes change.
- The old personal organization or membership survives.
- A user who shares a household with others can accept (must be 409 `already_in_household`).
- A user alone in a named household cannot accept, loses recipes, or leaves that household, its menus or its invitations behind.
- Accepting twice, or two concurrent accepts, adds two memberships or succeeds twice.
- A full household accepts a ninth member.
- A refused accept changes any data.
- Another invitation of the same address to the household stays pending.

Leaving and removing:

- The owner can leave, alone or not (must be 409 `owner_cannot_leave`).
- A non-owner can remove members (403 `not_owner`); the owner can remove themselves or a stranger.
- The departed user has no household, keeps access to the household's recipes, or takes them along.
- Invitations sent by the departed user stay usable.
- A departed user can still invite or cancel for the old household.

## Run

From `frontend/`, run:

```bash
pnpm e2e:real-stack e2e/real-stack/household-join.scenario.js
```

Invitation email goes to a loopback capture server, as in
[HOUSEHOLD-INVITE.md](HOUSEHOLD-INVITE.md). Results land in
`e2e/artifacts/real-stack-household-join-results.json`.
See [real-stack prerequisites](REAL-STACK.md).
