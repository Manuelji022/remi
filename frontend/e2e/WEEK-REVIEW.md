# Weekly menu review

Written before the implementation. The checks run on the real stack (real server,
session, PostgreSQL and planner; see [REAL-STACK.md](REAL-STACK.md)):

```bash
cd frontend
REAL_STACK_SERVER=build bash e2e/real-stack/run.sh e2e/real-stack/week-review.scenario.js
```

Artifacts: `artifacts/week-review/` (assertions JSON and Spanish screenshots at
390 and 1440 wide, with synthetic recipes).

## Meal list: acceptance criteria

1. The preview shows the week as one ordered list of seven days, Monday first.
2. From 48rem, lunch and dinner sit side by side in two aligned columns; below
   it they stack, with no sideways scroll at 390.
3. A meal that is not cooked says why: `Oficina` for an office lunch, `Fuera`
   when eating out. It offers no recipe choice.
4. Tapping a recipe opens its options; picking one changes that meal only,
   generates nothing and saves nothing.
5. The keyboard does the same: Enter opens, arrows move, Enter picks, Escape
   leaves the meal as it was, and focus returns to the recipe.
6. Every recipe target is at least 44px tall and no two overlap.
7. The saved week keeps its board of day notes, with no recipe choice.

## Ways it could fail

- The list reorders past days away or stacks them like the saved board does.
- An office or eating-out meal is shown as an empty, editable recipe.
- Picking a recipe edits the other meal or the same meal of another day.
- A long recipe name overflows its column or clips at 390.
- The options appear before the recipe catalog of that week has loaded, or stay
  usable while the preview is being saved.
- The accessible name of a recipe button says neither the recipe nor the meal.
- The saved board gains buttons or loses its past-days stack.
