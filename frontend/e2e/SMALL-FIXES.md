# A name with a dollar sign, the install button and the done screen

Written before the fix. The checks run on the real stack (see
[REAL-STACK.md](REAL-STACK.md)):

```bash
cd frontend
bash e2e/real-stack/run.sh e2e/real-stack/small-fixes.scenario.js
```

The scenario runs every check and then lists the ones that failed.

## Ways it could fail

- The browser offers to install on another page, and the landing page reached
  from there has no Install button.
- A name containing `$` is shown changed, because it is read as a replacement
  pattern.
- The done screen sends people to a "Preferences" place that does not exist.
