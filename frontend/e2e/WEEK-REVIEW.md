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
7. The saved week keeps its board of day notes. Tapping a home meal lets you
   swap with the same meal on another day, move to an empty meal, clear the
   recipe, or pick another compatible one. Each choice saves immediately.
8. On a phone, a day's context label (`Comer fuera`) wraps inside the day's
   column and never covers the meals beside it.

## Ways it could fail

- The list reorders past days away or stacks them like the saved board does.
- An office or eating-out meal is shown as an empty, editable recipe.
- Picking a recipe edits the other meal or the same meal of another day.
- A long recipe name overflows its column or clips at 390.
- The options appear before the recipe catalog of that week has loaded, or stay
  usable while the preview is being saved.
- The accessible name of a recipe button says neither the recipe nor the meal.
- The saved board loses its past-days stack, offers an away meal as a
  destination, or overwrites a dish instead of exchanging the two.
- Cancelling saves a change, a failed edit changes the board, or the database
  disagrees with the board after a move.

## Review screen: acceptance criteria

1. The preview is headed `Tu menú para la semana`, takes focus on arrival, says
   how to change a meal, and has `Editar días` beside the heading.
2. The week switcher stays on the reviewed week. `Planificar semana` and the
   shopping list, unusable during a review, are not shown until it ends.
3. The summary counts the meals to cook as listed, with office days and meals
   out. It is a column beside the list on desktop and a bar pinned to the bottom
   on phones; the save button is on screen without scrolling.
4. The save button reads `Guardar menú`, or `Reemplazar menú` when the week
   already has a menu. One click saves, with no confirmation dialog.
5. `Generar otra` and `Descartar vista previa` are secondary. Discarding, leaving
   the page and changing week ask first; keeping the preview changes nothing.
6. A failed save keeps the preview, shows the error and `Reintentar el guardado`
   by the save button, and the retry saves.
7. `Editar días` reopens the plan screen; cancelling restores the preview.
8. Tour steps 2 and 3 still appear.

## Ways it could fail

- The pinned bar covers the last meal or the secondary actions for good.
- The summary keeps counting the schedule after a meal or a day changes.
- The label says `Guardar` over a saved week, or saving opens a new dialog.
- The retry is far from the button that failed, or missing.
- Week navigation silently drops the preview.
- Focus is lost after cancelling `Editar días`.
