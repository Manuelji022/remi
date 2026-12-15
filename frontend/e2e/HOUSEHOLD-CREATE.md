# Household creation real-stack verification

## Failure cases (written before implementation)

- A new user's household is not `personal`, or the user is not listed as its only member and owner.
- Creating a household keeps untrimmed input, leaves the kind `personal`, moves the user to another organization, or loses their recipes.
- A second create, or two concurrent creates, both succeed and the later one overwrites the name. The loser gets no 409 `household_exists`.
- Renaming works on a personal household (it must return 409 `household_not_created`), or fails for a member who is not the owner.
- Empty, blank, zero-width-only or 61-character names are accepted or change the stored name, or are refused for another reason than the name. A 60-character name is rejected.
- Members with the same join date swap places between reads.
- Members are listed by join date ahead of the owner, or a member is reported as owner.
- One user's create or rename changes another user's household.

## Run

From `frontend/`, run:

```bash
pnpm e2e:real-stack e2e/real-stack/household-create.scenario.js
```

Results land in `e2e/artifacts/real-stack-household-create-results.json`.
See [real-stack prerequisites](REAL-STACK.md).
