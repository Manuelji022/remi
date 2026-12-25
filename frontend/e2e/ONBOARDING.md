# Onboarding checks

Run on the real stack (see [REAL-STACK.md](REAL-STACK.md)):

```bash
cd frontend
bash e2e/real-stack/run.sh e2e/real-stack/onboarding.scenario.js
```

## What could go wrong

- Welcome greets with the full name, or the site header and footer show.
- A typed `?step=done` with nothing saved offers to finish.
- Continue is enabled with no recipes, or stays disabled after the first one.
- Enter does not save, or loses focus from the name field.
- **Generate my first menu** does not open the planner's schedule dialog, or
  opens it again after a reload.
- Spanish shows English copy, or a step drops the locale.

Not covered by the scenario: editing from the list, phone layout, a new account
arriving from two-factor, and real phones or screen readers.
