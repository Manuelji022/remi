# Leaving a household and removing members (page) real-stack verification

## Failure cases

- A solo owner is offered Leave or Remove; an owner is offered Leave; a member is offered Remove.
- Leaving or removing happens without a confirmation, or cancelling the dialog does it anyway.
- After leaving, the page or the planner still shows the old household's name, menu or recipes.
- A removed member stays listed, their sent invitations stay listed, or the focus is lost.
- A refused leave shows no copy or the raw code.
- Leaving after being removed elsewhere fails silently; removing someone who already left reports an error.
- Removing a member empties a half-typed invitation address.
- The dialog or the member list overflows a 375px screen.

## Run

From `frontend/`, run:

```bash
pnpm e2e:real-stack e2e/real-stack/household-leave-ui.scenario.js
```

Results land in `e2e/artifacts/real-stack-household-leave-ui-results.json`,
screenshots in `e2e/artifacts/household-leave/`.
See [real-stack prerequisites](REAL-STACK.md).
