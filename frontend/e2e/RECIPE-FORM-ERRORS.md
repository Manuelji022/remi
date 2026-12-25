# What the recipe form says about an ingredient

Written before the fix. The checks run on the real stack (see
[REAL-STACK.md](REAL-STACK.md)):

```bash
cd frontend
bash e2e/real-stack/run.sh e2e/real-stack/recipe-form-errors.scenario.js
```

## Ways it could fail

- A row with a quantity or unit and no name is dropped on save without a word.
- An error reads as plain text, with nothing marking it as one.
- A quantity such as 1/2 is refused with a message about negative numbers.
- A valid ingredient no longer saves.
