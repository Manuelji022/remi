# Ingredient quantities with a thousands separator

Written before the fix. The checks run on the real stack (see
[REAL-STACK.md](REAL-STACK.md)):

```bash
cd frontend
REAL_STACK_SERVER=build bash e2e/real-stack/run.sh e2e/real-stack/recipe-quantity.scenario.js
```

Artifacts: `artifacts/real-stack-recipe-quantity-results.json` and its `.png`.

## Ways it could fail

- Spanish `1.000` or English `1,000` is saved as 1.
- A decimal is read as thousands: Spanish `1,5` or `0.500`, English `1.000`.
- A thousands quantity with decimals (`1.000,5`) is refused.
- Opening a saved recipe and saving it unchanged alters a quantity.
