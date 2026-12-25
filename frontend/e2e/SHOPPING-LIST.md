# Shopping list with repeated recipes

Written before the fix. The checks run on the real stack (see
[REAL-STACK.md](REAL-STACK.md)):

```bash
cd frontend
REAL_STACK_SERVER=build bash e2e/real-stack/run.sh e2e/real-stack/shopping-list.scenario.js
```

Artifacts: `artifacts/real-stack-shopping-list-results.json` and its `.png`.

## Ways it could fail

- A recipe planned on several days is bought for one meal only.
- A recipe planned for lunch and dinner on the same day is bought once.
- An ingredient shared by two recipes is not summed across every meal.
- An ingredient without a quantity gets a number, or one line per meal.
- A recipe that is not planned this week reaches the list.
