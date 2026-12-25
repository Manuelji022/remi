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

UI failure cases (written before the UI steps):

- The account menu has no Household entry, or it goes somewhere other than `/household`.
- A personal household shows a members view, or has no way to create one.
- A blank name submits, or shows no message beside the field.
- Creating or renaming leaves the old heading, or a failed save shows no error and loses what was typed.
- Opening or closing the rename form loses keyboard focus.
- The planner shows anything about the household. Household set-up happens once, so the planner stays as it is.
- The account menu's Household entry does not name a created household, shows a name renamed elsewhere until reload, or does not lead to `/household`.
- A 60 character name overflows the menu or a 320px screen.
- A reload forgets the household.
- Renaming after creating announces the new name as created.
- Spanish pages show English copy.
- A name of only zero-width characters submits and reports a failed save instead of asking for a name.
- After creating, focus falls to the page body and nothing is announced.
- A household created elsewhere while the form is open replaces the form with no message.
- An older load that resolves after a save brings the old name back.
- A screen reader hears the entry without the household's name.
- The household title sits lower than the pending frame's title on a phone.

## Run

From `frontend/`, run:

```bash
pnpm e2e:real-stack e2e/real-stack/household-create.scenario.js
```

Results land in `e2e/artifacts/real-stack-household-create-results.json`, and the
screenshots (desktop 1440 and phone 375, English and Spanish) in
`e2e/artifacts/household-create/`.
See [real-stack prerequisites](REAL-STACK.md).
