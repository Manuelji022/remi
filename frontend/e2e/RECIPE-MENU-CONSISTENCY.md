# Recipe/menu consistency regression

Recipes are managed on the onboarding recipe step (`/onboarding?step=recipes`), opened from the planner header's "Add recipes" button. The Preferences panel and its "My Recipes" tab were removed, and with them the `recipe-menu-consistency` browser harness that drove them. The onboarding harness (`onboarding.browser.js`) now covers adding, editing and deleting recipes against a synthetic fixture.

## Failure cases

1. **A recipe cannot cover both meals.** This fails if ticking Lunch clears Dinner, if the form accepts neither meal, if the save drops a meal, or if the planner offers the saved recipe in only one meal.
2. **An edited recipe loses a meal after a reload.** This fails if editing a dinner recipe to add lunch does not keep both meals after reloading the recipe list.
3. **A deleted recipe still reaches the menu.** This fails if a recipe deleted from its edit sheet is still offered when generating.

## Real-stack checks

From `frontend/`, against a disposable Postgres database (Linux/Docker only):

- `pnpm e2e:real-stack e2e/real-stack/recipe-meal-slots.scenario.js` creates a recipe for both meals on the onboarding recipe step, deletes the two seeded recipes there, then generates and saves a menu that uses the new recipe for all 14 meals (cases 1 and 3).
- `pnpm e2e:real-stack e2e/real-stack/recipe-catalog-edit.scenario.js` edits a dinner recipe to add lunch and reloads the list (case 2).

The recorded results ([meal slots](artifacts/real-stack-recipe-meal-slots-results.json), [catalog edit](artifacts/real-stack-recipe-catalog-edit-results.json)) predate the move from the Preferences panel to the onboarding recipe step; rerun both scenarios to refresh them.
