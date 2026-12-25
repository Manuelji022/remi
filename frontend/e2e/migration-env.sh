#!/usr/bin/env bash
# Failure cases: MIGRATION-ENV.md
set -euo pipefail
cd "$(dirname "$(realpath "$0")")/.."
root="$PWD"
artifact="$root/e2e/artifacts/migration-env-results.txt"
container="remi-migration-env-$$"
tmp="$(mktemp -d)"
cleanup() {
  docker rm -f -v "$container" >/dev/null 2>&1 || true
  cd "$root"
  rm -rf "$tmp"
}
trap cleanup EXIT

docker run --pull=never --rm -d --name "$container" \
  -e POSTGRES_PASSWORD=synthetic -p 127.0.0.1::5432 postgres:18 >/dev/null
port="$(docker port "$container" 5432/tcp)"
base="postgres://postgres:synthetic@127.0.0.1:${port##*:}"
for _ in $(seq 1 60); do
  docker exec "$container" pg_isready -h 127.0.0.1 -U postgres >/dev/null 2>&1 && break
  sleep 1
done
sql() { docker exec -i -e PGOPTIONS=--client-min-messages=warning "$container" psql -U postgres -v ON_ERROR_STOP=1 -qtA -d "$1" -c "$2"; }

mkdir "$tmp/app"
cp -R drizzle drizzle.config.ts scripts src package.json tsconfig.json "$tmp/app/"
ln -s "$root/node_modules" "$tmp/app/node_modules"
cd "$tmp/app"

settings="BETTER_AUTH_SECRET=synthetic-secret-of-at-least-32-characters
BETTER_AUTH_URL=http://localhost:3001
DEV_SEED_USER_NAME=Seeded
DEV_SEED_USER_EMAIL=seeded@example.invalid
DEV_SEED_USER_PASSWORD=local-synthetic-password"
clean() { env -i PATH="$PATH" HOME="$HOME" "$@"; }
migrated() { sql "$1" "select to_regclass('public.\"user\"') is not null"; }
seeded() {
  [[ "$(migrated "$1")" == t ]] || { echo f; return; }
  sql "$1" "select exists (select 1 from \"user\" where email = 'seeded@example.invalid')"
}

failed=0
: >"$tmp/results.txt"
# check <name> <expected database> <.env contents> <.env.local contents> [shell variable]
check() {
  local name="$1" expected="$2" db got_migrate='' got_seed=''
  for db in env_db local_db shell_db; do
    sql postgres "drop database if exists $db with (force)"
    sql postgres "create database $db"
  done
  rm -f .env .env.local
  [[ -z "$3" ]] || printf '%s\n%s\n' "$3" "$settings" >.env
  [[ -z "$4" ]] || printf '%s\n' "$4" >.env.local
  [[ -n "$3" ]] || printf '%s\n' "$settings" >>.env.local
  clean ${5:+"$5"} node_modules/.bin/drizzle-kit migrate >"$tmp/command.log" 2>&1 || { cat "$tmp/command.log"; exit 1; }
  for db in env_db local_db shell_db; do [[ "$(migrated $db)" != t ]] || got_migrate+="$db"; done
  # Seed every database's schema so the seed command's own choice shows.
  for db in env_db local_db shell_db; do
    [[ "$(migrated $db)" == t ]] || clean DATABASE_URL="$base/$db" node_modules/.bin/drizzle-kit migrate >>"$tmp/command.log" 2>&1
  done
  clean ${5:+"$5"} node_modules/.bin/tsx scripts/seed-dev-user.ts >"$tmp/command.log" 2>&1 || { cat "$tmp/command.log"; exit 1; }
  for db in env_db local_db shell_db; do [[ "$(seeded $db)" != t ]] || got_seed+="$db"; done
  local verdict=PASS
  [[ "$got_migrate" == "$expected" && "$got_seed" == "$expected" ]] || { verdict=FAIL; failed=1; }
  printf '%s %s: expected %s, migrated %s, seeded %s\n' \
    "$verdict" "$name" "$expected" "${got_migrate:-none}" "${got_seed:-none}" | tee -a "$tmp/results.txt"
}

env_url="DATABASE_URL=$base/env_db"
local_url="DATABASE_URL=$base/local_db"
check 'both files' local_db "$env_url" "$local_url"
check 'quotes and a comment' local_db "DATABASE_URL=\"$base/env_db\" # shared" "DATABASE_URL='$base/local_db'"
check 'shell over both files' shell_db "$env_url" "$local_url" "DATABASE_URL=$base/shell_db"
check 'only .env' env_db "$env_url" ''
check 'only .env.local' local_db '' "$local_url"

mkdir -p "$(dirname "$artifact")"
cp "$tmp/results.txt" "$artifact"
exit "$failed"
