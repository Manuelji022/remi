# Noticing another household after a failed first check

Written before the fix. The checks run on the real stack (see
[REAL-STACK.md](REAL-STACK.md)):

```bash
cd frontend
bash e2e/real-stack/run.sh e2e/real-stack/household-watch.scenario.js
```

## Ways it could fail

- The first household check fails, the user moves to another household, and the
  planner keeps showing the old household's week.
- The later check takes the new household as the one on screen, so a save goes
  into it.
