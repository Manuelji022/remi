# Remi frontend

# Getting Started

To run this application:

```bash
pnpm install
pnpm dev
```

# Building For Production

To build this application for production:

```bash
pnpm build
```

## Local development account

To create a repeatable local account, set `DEV_SEED_USER_NAME`,
`DEV_SEED_USER_EMAIL`, and `DEV_SEED_USER_PASSWORD` in `.env`, then run:

```bash
pnpm db:migrate
pnpm db:seed-user
```

The seed command creates a Better Auth email/password account and leaves an
existing account's password unchanged. It requires a localhost auth URL. For a
remote development database only, set `DEV_SEED_ALLOW_REMOTE_DATABASE=true`
after confirming the target; the command refuses remote databases by default.
Sign in through the normal login page.
Password sign-in requires an email code on a new browser, so configure
`RESEND_API_KEY` and `OTP_EMAIL_FROM` and use an inbox you can access. On the code
screen, users can opt in to remember the browser for 30 days. Successful password
sign-ins renew the trust period. Logging out still requires a password to sign back in.

This is seed data, not a schema migration: migrations define database structure
and run across environments. Seed only a development database; localhost is
required by default, and a remote development database requires the explicit
opt-in above.

### Google sign-in (optional)

Create a **Web application** OAuth client in Google Cloud. Add the exact
`BETTER_AUTH_URL` plus `/api/auth/callback/google` as an authorized redirect URI
for each environment, for example `http://localhost:3001/api/auth/callback/google`.
Use the production HTTPS origin for production. Set `GOOGLE_CLIENT_ID` and
`GOOGLE_CLIENT_SECRET` in the server environment and restart the app. Do not put
the secret in a `VITE_` variable. The button is hidden unless both values are set.

Google sign-in does not send an additional Remi code. For an existing password
account, the local email must be verified before Better Auth can link a matching
Google account. Complete a password sign-in with an email code once if needed.
Automatic linking only treats Google as authoritative for verified Gmail and
Google Workspace addresses; other existing accounts can keep using password sign-in.

### Mock recipes

`drizzle/0005_seed_mock_recipes.sql` adds 25 lunch/dinner recipes with ingredients
for the existing mock account `manueljialt@gmail.com`. It does not create a user
or modify other accounts. `pnpm db:migrate` applies it automatically if that
account already exists; otherwise it safely skips the data insert.

If migrations ran before you created the development account, load the seed data
from `frontend/` with `DATABASE_URL` exported. Convert the original fixture's
meal column to the current array format as you load it:

```bash
sed -e 's/"name", "slot")/"name", "slots")/' \
    -e 's/SELECT id, mock_user_id, name, slot/SELECT id, mock_user_id, name, ARRAY[slot]/' \
    drizzle/0005_seed_mock_recipes.sql | psql "$DATABASE_URL" -v ON_ERROR_STOP=1
```

This file targets the email above, not `DEV_SEED_USER_EMAIL` dynamically. Reapplying
it does not duplicate recipes or overwrite existing recipe/ingredient edits.

When accessing the dev server through Tailscale with `pnpm dev --host`, add the
exact browser origin to `BETTER_AUTH_TRUSTED_ORIGINS` in `.env`, for example
`http://100.x.y.z:3001` for a Tailscale IP or
`https://machine.tailnet-name.ts.net` for Tailscale Serve. Keep this an
explicit origin (no wildcard) and restart the dev server after changing it.

## Testing

This project uses [Vitest](https://vitest.dev/) for testing. You can run the tests with:

```bash
pnpm test
```

## Styling

This project uses vanilla CSS

## Linting & Formatting

This project uses [eslint](https://eslint.org/) and [prettier](https://prettier.io/) for linting and formatting. Eslint is configured using [tanstack/eslint-config](https://tanstack.com/config/latest/docs/eslint). The following scripts are available:

```bash
pnpm lint
pnpm format
pnpm check
```

## Deploy with Nitro

This project uses Nitro as a generic server adapter, so it can run on any Node-compatible host.

```bash
pnpm build
node .output/server/index.mjs
```

The build output is a self-contained Node server. To deploy, push the `.output/` directory to your host (Render, Fly.io, your own VPS, etc.) and run the server command above.

For host-specific presets (Vercel, Netlify, Cloudflare, AWS Lambda, etc.) and tuning, see https://v3.nitro.build/deploy.

## Source organization

Feature code lives in `src/features/<feature>/` (for example `auth`, `recipes`, `weekly-menu`, and `home`). Keep feature-specific pages, components, domain logic, server functions, styles, and tests together. `src/routes/` contains only TanStack file-route declarations that connect URLs to feature pages. Feature-agnostic UI primitives live in `src/components/primitives/`; shared infrastructure (database, i18n, and global styles) lives in `src/shared/`. The app shell lives in `src/app/`.
