# Household ownership real-stack verification

## Failure cases

- Migrating the PR 1 schema loses a recipe, its ingredient, a weekly menu, or any of its seven days. The recipe loses its author, a row maps to the wrong household, or a day loses its recipe references.
- The migration silently discards a row whose user has no membership.
- Two signed-in users saving the same calendar week overwrite each other's data, see each other's recipes or menus, or have the wrong household or recipe author recorded.
- Another household's recipe ID can be used to resolve its name through a weekly menu or to save, edit, or delete it. Rejected calls change the original recipe or either saved menu.
- A session's active organization overrides the user's membership. A missing membership remains missing, adopts another household, creates multiple memberships on retry, or grants access to the prior household's data.

## Run

From `frontend/`, run:

```bash
pnpm e2e:real-stack e2e/real-stack/household-isolation.scenario.js
```

The runner seeds recipe and menu data on the PR 1 schema before running all
migrations. Results land in
`e2e/artifacts/real-stack-household-isolation-results.json`.
See [real-stack prerequisites](REAL-STACK.md).
