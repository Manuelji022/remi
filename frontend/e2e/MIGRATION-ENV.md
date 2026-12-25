# Which database migrations and seeding change

Written before the fix. The app (through Vite) lets `.env.local` override `.env`,
and a variable set in the shell override both. Migrations and the seed command
must pick the same database.

```bash
cd frontend
bash e2e/migration-env.sh
```

It runs the real commands against throwaway databases in a local Postgres
container, from a copy of the app, so no dotenv file of yours is read.
Artifact: `artifacts/migration-env-results.txt`.

## Ways it could fail

- With `DATABASE_URL` in both files, migrations or seeding change the `.env`
  database while the app uses the `.env.local` one.
- A `DATABASE_URL` set in the shell no longer wins over the files.
- A project with only `.env`, or only `.env.local`, stops working.
- Quotes or a trailing comment in `.env` make its value win again.
