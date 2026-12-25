import { existsSync, readFileSync } from 'node:fs'
import { parseEnv } from 'node:util'

import { defineConfig } from 'drizzle-kit'

// Same precedence as the app: the shell, then .env.local, then .env.
const read = (file: string) =>
  existsSync(file) ? parseEnv(readFileSync(file, 'utf8')) : {}
const shared = read('.env')
for (const [name, value] of Object.entries({
  ...shared,
  ...read('.env.local'),
})) {
  // drizzle-kit loads .env before this file, so a value equal to the one there
  // is not from the shell and .env.local may replace it.
  if (process.env[name] === undefined || process.env[name] === shared[name]) {
    process.env[name] = value
  }
}

export default defineConfig({
  schema: './src/shared/db/schema.ts',
  out: './drizzle',
  dialect: 'postgresql',
  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },
})
