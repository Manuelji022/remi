# Failure cases (written before implementation)

Review regressions (documented before fixes): direct-PID SIGTERM can defer cleanup during a foreground helper; Chromium background connections can escape the app origin; a JavaScript CLI launcher can outlive its timeout through a native child holding pipes open. The regression check must stop a deliberately stalled helper, and network probes plus a socket trace must fail on any successful non-loopback connection.

- The isolated frontend copy's pnpm workspace metadata omits `packages`, so current pnpm exits before running migrations or the scenario.
- Inherited credentials or dotenv loading could target the shared remote database.
- A failed assertion or signal could leak PostgreSQL, the browser, or the dev server.
- A stale/unsigned cookie or a pending 2FA challenge could masquerade as authentication.
- Missing migrations or recipes seeded for another account could invalidate the test.
- HTTP interception could answer instead of the authenticated server.
- A production server could silently disable mock AI; occupied ports could select another app.
- Saving the wrong week or different assignments could look correct in a screenshot.
- Errors could overwrite the saved week.

## Running

Requires a Linux execution host, Docker, an already cached `postgres:18` image (`docker pull postgres:18`
when preparing the machine), Node, pnpm, `curl`, `setsid`, `grep`, and the native
`agent-browser` 0.38.2+ native Linux ELF CLI with Chromium installed (`agent-browser install`).
Shell/JavaScript launchers are refused before Docker starts. For an npm/pnpm installation:

```bash
export REAL_STACK_BROWSER_BIN="$(realpath "$(agent-browser skills path core)/../../bin/agent-browser-linux-x64")"
```

agent-browser 0.45.0 ships the binary in a platform package instead. To use it
without touching a global install, run `npm install agent-browser@0.45.0` in an
empty directory and set `REAL_STACK_BROWSER_BIN` to the absolute path of its
`node_modules/@agent-browser/cli-linux-x64-gnu/bin/agent-browser`.

An ELF `agent-browser` already on PATH needs no override. `timeout`, `od`, and `pgrep`
are also required for bounded cleanup and its regression check.

```bash
cd frontend
pnpm install --frozen-lockfile
pnpm e2e:real-stack e2e/real-stack/ai-weekly-menu.scenario.js
# Optional explicit artifact destination:
bash e2e/real-stack/run.sh e2e/real-stack/ai-weekly-menu.scenario.js /tmp/menu-results.json
```

Expected output: PASS lines for authentication, dialog/skeleton/preview, persistence,
error and stale mock failures, deterministic regeneration, and
cleanup. Any failed assertion exits nonzero. JSON (including assertion failure)
lands in `e2e/artifacts/real-stack-ai-weekly-menu-results.json`; screenshots share
its stem (`.png`, `-error.png`). Early setup failures produce console errors rather
than a success artifact. Artifacts contain synthetic data and no session token.

## Coverage and safety

Unlike `AI-WEEKLY-MENU.md`'s intercepting harness, this exercises the actual
TanStack server functions, Better Auth session lookup, migrations, recipe catalog,
menu persistence. Application responses are never intercepted or replaced with HTTP fixtures. The browser domain allowlist blocks non-local requests. Without a mock parameter, generation runs the deterministic planner with no provider transport. The development-only flag enables failure/empty scenarios. Concurrent generations are read-only and have no server lease or request quota.

The runner clears the inherited environment, never loads the workspace dotenv
files, and copies app inputs to a temporary directory excluding `.env*` and build
state before running migration or Vite tooling. It supplies a freshly generated
auth secret, local URLs, development mode, and `AI_WEEKLY_MENU_MOCK=true`. Both
runner and DB helper reject remote DB hosts; the helper additionally requires the
throwaway database name. PostgreSQL publishes only on dynamic `127.0.0.1` ports;
Vite uses a free port with `--strictPort` so a collision fails instead of silently
selecting a different app. EXIT/INT/TERM cleanup removes the container, browser,
server process group and temporary copy. Migration, seed and browser helpers run as tracked child process groups, with interruptible shell waits; cleanup sends TERM then KILL and bounds browser/Docker teardown commands. Success checks container absence and
closed server port. SIGKILL or machine failure cannot run shell traps.

Browser isolation uses a fresh explicit config (no user defaults), a loopback-only
`allowedDomains` list (also disables WebRTC), a closed loopback proxy for non-local
URLs, a localhost proxy bypass, DNS names mapped to loopback, disabled background
networking and disabled QUIC. This covers Chromium background requests as well as
the app tab; public-hostname and literal-public-IP fetch probes must fail. The
scenario records successful app-tab requests and rejects any non-loopback origin.
The Node preload `network.mjs` rejects non-local TCP, UDP and DNS calls before
modules load, including Vite workers. A public socket probe must fail. These are runtime network
boundaries, not an OS firewall against malicious native addons or arbitrary child
binaries. Docker itself uses its local daemon socket and only a cached image.

Repeatable teardown checks exercise the real initialized server and a live helper:

```bash
bash e2e/real-stack/check-cleanup.sh failure
bash e2e/real-stack/check-cleanup.sh term
```

The first deliberately throws; the second stalls the helper and sends SIGTERM
only to the runner PID (not its process group). Both require the expected nonzero
exit, no owned container, a closed server port, deleted temp directory and stopped
descendants within 15 seconds. Their JSON artifacts land in
`e2e/artifacts/real-stack-cleanup-{failure,term}.json`.

For independent transport-level evidence, use `strace -f -yy -s 1 -e trace=network,write,writev`
on the complete command and inspect AF_INET/AF_INET6 destinations; the verified
run contains no non-loopback HTTP/DNS/TCP requests or UDP payloads, including Chromium. The helper fails if anything listens on the closed proxy port 9 rather than accidentally using a local forwarding proxy.
`strace` is optional for normal scenarios and is not required by the runner.

All ten migrations run, including 0009, which drops the unused AI generation tables. Migration 0005 seeds 26 recipes only for
`manueljialt@gmail.com`, so it skips this fresh database; the helper instead adds
a known synthetic lunch and dinner to its own synthetic user. The menu scenario then seeds nine fixed-ID recipes per slot plus a saved current-week lunch/dinner to verify history avoidance.

Session setup uses the app's `auth.$context.internalAdapter` and DB modules.
Better Auth 1.7.10's `two-factor/verify-two-factor.mjs`, `valid()` path, creates a
normal session and calls `setSessionCookie` after consuming the challenge. There
is no separate per-session 2FA flag. The helper reproduces that terminal state
with `twoFactorEnabled=true`, an adapter-created session, and the cookie name from
the auth context. It signs the token exactly as Better Call does: HMAC-SHA256,
base64 signature, `token.signature`, URI encoded. The browser receives that cookie
via its native cookie command with HttpOnly; no init script supplies authentication. The menu scenario's init script only observes request bodies.
The real `/api/auth/get-session` must return the seeded identity with 2FA enabled
and must reject a tampered signature before any UI scenario runs. This bypasses
proof of possession of an OTP; it does not test the email/OTP login flow.

The scenario keeps one authenticated document for the user journey and changes the mock query with `history.replaceState`; it discards unaccepted previews through real UI controls between generations. Repeated full-document reloads intermittently left the client session pending during development runs and are not covered by this harness.

Known limit: Chromium performs kernel route lookups using `connect()` on UDP sockets (for example an IPv6 reachability probe). Those packet-free route probes are not blocked and are not egress; the trace distinguishes them from TCP connections and verifies that no payload is sent on non-loopback UDP sockets. This harness is for trusted scenarios and binaries, not a host-wide firewall.

The default planner scenario does not cover email delivery, the OTP login UI,
concurrent browser sessions, timezone rollover, or production-mode deployment.

## Sign-in verification

```bash
pnpm e2e:real-stack e2e/real-stack/auth-sign-in.scenario.js
```

This scenario signs up a disposable user and uses actual password, email-code,
and session endpoints. It reads the generated OTP from the throwaway database
without delivering email. It verifies that the remember option is opt-in, that
it works after logout, and that expired trust still requires a code. Synthetic
Google credentials exercise authorization initiation and localized cancellation
without contacting Google. A successful Google token exchange and account
linking still require a live Google OAuth client and test account.

## Adding a scenario (ten-line recipe)

1. Copy `real-stack/ai-weekly-menu.scenario.js` to a new `*.scenario.js`.
2. Export an async default function receiving the helper object.
3. `open(undefined, 'Generate menu')` loads the planner once, then switches the mock URL and discards previews through the UI.
4. `browser(args)` runs native agent-browser CLI commands and rejects failures.
5. `click(name)` clicks an exact accessible button name.
6. `wait(expression)` waits for a DOM condition; `evaluate(expression)` reads DOM data.
7. `assert` is Node's strict assertion API; a failure makes the run fail.
8. `saved()` queries owned persisted days.
9. `emit(description, evidence)` records PASS evidence; `artifact` names screenshots.
10. Run `pnpm e2e:real-stack e2e/real-stack/your-name.scenario.js`; cookie setup is automatic.

Current planner failure modes and backend checks are recorded in [DETERMINISTIC-WEEKLY-MENU.md](DETERMINISTIC-WEEKLY-MENU.md).

## Deterministic planner verification

The scenario generates twice from fresh flows with variant 0, checks identical menus, then checks that Generate another sends variant 1 and changes the proposal. It checks covered slots, owned catalog IDs and meal-slot compatibility, current-week history avoidance, manual editing without extra generation, and exact persisted menu/schedule equality. A read-only fetch observer installed before hydration records actual request payloads; it never replaces responses.

On success, the additional artifact is `e2e/artifacts/deterministic-weekly-menu-results.json`, with fixed synthetic IDs and no timestamps, durations, ports or generated database IDs. Preview/accepted screenshots use the same stem. Verify repeatability from frontend:

```bash
pnpm e2e:real-stack e2e/real-stack/ai-weekly-menu.scenario.js
cp e2e/artifacts/deterministic-weekly-menu-results.json /tmp/deterministic-weekly-menu-first.json
pnpm e2e:real-stack e2e/real-stack/ai-weekly-menu.scenario.js
shasum /tmp/deterministic-weekly-menu-first.json e2e/artifacts/deterministic-weekly-menu-results.json
cmp /tmp/deterministic-weekly-menu-first.json e2e/artifacts/deterministic-weekly-menu-results.json
```

Observed on 2026-12-03 on Linux (Node 24.15.0, Docker 29.9.3, agent-browser 0.45.0): two consecutive runs passed, including cleanup, and produced byte-identical deterministic artifacts (SHA-256 `54fd0f69b06b2a9ddb5354119ef965ad83341c7701360468b4d5603d99f141f7`). `check-cleanup.sh failure` and `check-cleanup.sh term` also passed. The checksum depends on the target week, so only compare runs made for the same week. macOS cannot run this harness (BSD realpath rejects `-m`).
