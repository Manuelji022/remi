# Controls that recover after an interruption

Written before the fix. The checks run on the real stack (see
[REAL-STACK.md](REAL-STACK.md)):

```bash
cd frontend
bash e2e/real-stack/run.sh e2e/real-stack/ui-recovery.scenario.js
```

The scenario runs every check and then lists the ones that failed.

## Ways it could fail

- After coming back from Google, the button stays on "Connecting" and disabled.
- A new password that cannot be saved says the reset link could not be sent.
- A menu once opened with ArrowUp opens on its last row ever after.
- A list open while the window crosses 1024px closes without giving focus back.
  Chrome already returns it; the check guards that.
- A tapped toast never leaves.
