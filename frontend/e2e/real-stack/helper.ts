import assert from 'node:assert/strict'
import { createHmac } from 'node:crypto'
import { readFile, writeFile } from 'node:fs/promises'
import { spawn } from 'node:child_process'
import postgres from 'postgres'
import { createConnection } from 'node:net'

const url = process.env.DATABASE_URL!
assert(['localhost', '127.0.0.1'].includes(new URL(url).hostname))
assert.equal(new URL(url).pathname, '/remi_real_stack')
assert.equal(process.env.NODE_ENV, 'development')
assert.equal(process.env.AI_WEEKLY_MENU_MOCK, 'true')
const sql = postgres(url, { max: 1 })
const [, , mode, cookiePath, artifact] = process.argv
const userId = 'real-stack-user'
const { auth } = await import('#/features/auth/auth')
const { db } = await import('#/shared/db')
const ctx = await auth.$context
async function signedCookie(id: string) {
  // Same terminal state as two-factor/verify-two-factor.valid().
  const session = await ctx.internalAdapter.createSession(id, false)
  assert(session)
  const signature = createHmac('sha256', ctx.secret)
    .update(session.token)
    .digest('base64')
  return `${ctx.authCookies.sessionToken.name}=${encodeURIComponent(`${session.token}.${signature}`)}`
}

try {
  if (mode === 'seed') {
    // Keep the synthetic household stable across runs so generation is repeatable.
    const householdId = 'real-stack-household'
    await sql`insert into "user" (id,name,email,email_verified,two_factor_enabled) values (${userId},'Synthetic E2E','real-stack@example.invalid',true,true)`
    await sql`insert into organization (id,name,slug,created_at) values (${householdId},'Synthetic E2E',${householdId},now())`
    await sql`insert into member (id,user_id,organization_id,role,created_at) values ('real-stack-member',${userId},${householdId},'owner',now())`
    await writeFile(
      cookiePath,
      JSON.stringify({ cookie: await signedCookie(userId), userId }),
      {
        mode: 0o600,
      },
    )
    // 0005 targets manueljialt@gmail.com and skips a fresh database. Seed ours.
    for (const slot of ['lunch', 'dinner']) {
      await sql`insert into recipe (id,organization_id,created_by_user_id,name,slots) values (${`e2e-${slot}`},${householdId},${userId},${`Synthetic ${slot}`},ARRAY[${slot}]::text[])`
    }
    const { entries } = JSON.parse(
      await readFile(
        new URL('../../drizzle/meta/_journal.json', import.meta.url),
        'utf8',
      ),
    ) as { entries: unknown[] }
    assert.equal(
      (await sql`select * from drizzle.__drizzle_migrations`).length,
      entries.length,
    )
    await sql`select * from weekly_menu limit 0`
    await sql`select * from weekly_menu_day limit 0`
    console.log(
      'PASS all migrations, synthetic recipes, post-2FA session seeded',
    )
  } else {
    const { cookie } = JSON.parse(await readFile(cookiePath, 'utf8'))
    const authUrl = process.env.BETTER_AUTH_URL
    assert(authUrl, 'BETTER_AUTH_URL is required')
    const base = new URL(authUrl).origin
    const browserBin = process.env.REAL_STACK_BROWSER_BIN
    assert(browserBin)
    const session = await fetch(`${base}/api/auth/get-session`, {
      headers: { cookie },
    }).then((r) => r.json())
    assert.equal(session.user.id, userId)
    assert.equal(session.user.twoFactorEnabled, true)
    const invalid = await fetch(`${base}/api/auth/get-session`, {
      headers: { cookie: `${cookie}tampered` },
      signal: AbortSignal.timeout(10000),
    }).then((r) => r.json())
    assert.equal(invalid, null)
    const results: object[] = []
    const emit = (check: string, evidence: unknown = true) => {
      results.push({ check, verdict: 'PASS', evidence })
      console.log(`PASS ${check}`)
    }
    const browser = (args: string[]) =>
      new Promise<unknown>((resolve, reject) => {
        const child = spawn(
          browserBin,
          [
            '--session',
            process.env.REAL_STACK_BROWSER!,
            '--init-script',
            new URL('./observe-generation.init.js', import.meta.url).pathname,
            ...(process.env.REMI_ANALYTICS_TEST_LOG
              ? [
                  '--init-script',
                  new URL('./analytics.init.js', import.meta.url).pathname,
                ]
              : []),
            '--json',
            ...args,
          ],
          { timeout: 45000, killSignal: 'SIGKILL' },
        )
        let out = '',
          error = ''
        child.stdout.on('data', (chunk) => {
          out += chunk
        })
        child.stderr.on('data', (chunk) => {
          error += chunk
        })
        child.on('error', reject)
        child.on('close', (code) => {
          try {
            const response = JSON.parse(out)
            if (code || !response.success)
              throw Error(JSON.stringify(response.error ?? response))
            resolve(response.data)
          } catch (e) {
            reject(
              new Error(
                `${args[0] === 'cookies' ? 'cookie setup' : args.join(' ')}: ${String(e)} ${error}`,
              ),
            )
          }
        })
      })
    const evaluate = async (source: string) => {
      const data = (await browser(['eval', source])) as { result: unknown }
      return data.result
    }
    const wait = (condition: string) => browser(['wait', '--fn', condition])
    const click = (name: string) =>
      browser(['find', 'role', 'button', 'click', '--name', name, '--exact'])
    const useSession = async (id: string) => {
      const sessionCookie = id === userId ? cookie : await signedCookie(id)
      const separator = sessionCookie.indexOf('=')
      await browser([
        'cookies',
        'set',
        sessionCookie.slice(0, separator),
        sessionCookie.slice(separator + 1),
        '--url',
        base,
        '--httpOnly',
      ])
    }
    const browserState = { loaded: false }
    const open = async (
      mock: string | undefined,
      generateButtonLabel: string,
    ) => {
      const pageUrl = `${base}/weekly-menu-planner${mock ? `?mock=${mock}` : ''}`
      if (!browserState.loaded) {
        await browser(['open', base])
        for (const target of ['https://example.com', 'http://1.1.1.1']) {
          assert.equal(
            await evaluate(
              `fetch(${JSON.stringify(target)}, {signal:AbortSignal.timeout(3000)}).then(()=>false,()=>true)`,
            ),
            true,
          )
        }
        emit('browser rejects public hostname and public IP probes')
        await useSession(userId)
        await browser(['set', 'viewport', '1440', '1200'])
        await browser(['open', pageUrl])
        browserState.loaded = true
      } else {
        if (await evaluate("!!document.querySelector('.planner-ai-preview')")) {
          await click('Discard preview')
          await click('Discard generated preview')
        }
        await evaluate(
          `history.replaceState(null, '', ${JSON.stringify(pageUrl)}); true`,
        )
      }
      await wait(
        `Array.from(document.querySelectorAll('button')).some(button => button.textContent.trim() === ${JSON.stringify(generateButtonLabel)} && !button.disabled)`,
      )
    }
    // Makes the server's context read fail; the disposable DB is restored even on failure.
    const withRecipeTableHidden = async (run: () => Promise<void>) => {
      await sql`alter table recipe rename to recipe_hidden_e2e`
      try {
        await run()
      } finally {
        await sql`alter table recipe_hidden_e2e rename to recipe`
      }
    }
    const withSessionTableHidden = async (run: () => Promise<void>) => {
      await sql`alter table "session" rename to session_unavailable_e2e`
      try {
        await run()
      } finally {
        await sql`alter table session_unavailable_e2e rename to "session"`
      }
    }
    const withSessionExpiry = async (
      seconds: number,
      run: (expiresAt: string) => Promise<void>,
    ) => {
      const previous =
        await sql`select id, expires_at from "session" where user_id=${userId}`
      const expiresAt = new Date(Date.now() + seconds * 1000)
      await sql`update "session" set expires_at=${expiresAt} where user_id=${userId}`
      try {
        await run(expiresAt.toISOString())
      } finally {
        for (const row of previous)
          await sql`update "session" set expires_at=${row.expires_at} where id=${row.id}`
      }
    }
    const withSessionUserChanged = async (run: () => Promise<void>) => {
      const otherUserId = 'real-stack-other-user'
      await sql`insert into "user" (id, name, email) values (${otherUserId}, 'Other synthetic account', 'other-real-stack@example.invalid')`
      try {
        await sql`update "session" set user_id=${otherUserId} where user_id=${userId}`
        await run()
      } finally {
        await sql`update "session" set user_id=${userId} where user_id=${otherUserId}`
        await sql`delete from "user" where id=${otherUserId}`
      }
    }
    const householdId = (
      await sql`select organization_id from member where user_id=${userId}`
    )[0].organization_id
    const saved = async () =>
      Array.from(
        await sql`select m.week_start::text, d.day,d.context,d.scope,d.lunch_recipe_id,d.dinner_recipe_id from weekly_menu m join weekly_menu_day d on d.weekly_menu_id=m.id where m.organization_id=${householdId} order by d.day`,
      )
    const householdsForUser = async (id: string) =>
      Array.from(
        await sql`select o.id, o.name, o.slug, o.kind, m.role from member m join organization o on o.id = m.organization_id where m.user_id = ${id}`,
      )
    const insertMembership = (id: string, organizationId: string) =>
      sql`insert into member (id, user_id, organization_id, role, created_at) values ('duplicate-test-member', ${id}, ${organizationId}, 'member', now())`
    const latestEmailOtp = async () => {
      const rows =
        await sql`select value from verification where identifier like '2fa-otp-%' and expires_at > now() order by created_at desc limit 1`
      return rows.at(0)?.value.split(':')[0]
    }
    // Seed ample, owned, slot-specific alternatives.
    const seedDeterministicFixture = async () => {
      await sql`delete from weekly_menu where organization_id=${householdId}`
      await sql`delete from recipe where organization_id=${householdId}`
      for (const slot of ['lunch', 'dinner'])
        for (let i = 0; i < 9; i++) {
          const id = `det-${slot}-${i}`
          await sql`insert into recipe (id,organization_id,created_by_user_id,name,slots) values (${id},${householdId},${userId},${`Deterministic ${slot} ${i}`},ARRAY[${slot}]::text[])`
        }
      const current = new Date()
      current.setUTCDate(current.getUTCDate() - ((current.getUTCDay() + 6) % 7))
      const weekStart = current.toISOString().slice(0, 10)
      await sql`insert into weekly_menu (id,organization_id,week_start) values ('det-history',${householdId},${weekStart})`
      // A saved week is only readable with all seven days, as the app writes it.
      for (const day of [
        'Monday',
        'Tuesday',
        'Wednesday',
        'Thursday',
        'Friday',
        'Saturday',
        'Sunday',
      ]) {
        const monday = day === 'Monday'
        await sql`insert into weekly_menu_day (id,weekly_menu_id,organization_id,day,context,scope,lunch_recipe_id,dinner_recipe_id) values (${`det-history-${day}`},'det-history',${householdId},${day},null,'both',${monday ? 'det-lunch-0' : null},${monday ? 'det-dinner-0' : null})`
      }
      return {
        historyRecipeIds: ['det-lunch-0', 'det-dinner-0'],
        catalog: Array.from(
          await sql`select id,slots from recipe where organization_id=${householdId} order by id`,
        ),
      }
    }
    // Replaces the catalog with named recipes, for readable screenshots.
    const seedRecipes = async (
      names: Record<'lunch' | 'dinner', readonly string[]>,
    ) => {
      await sql`delete from weekly_menu where organization_id=${householdId}`
      await sql`delete from recipe where organization_id=${householdId}`
      for (const slot of ['lunch', 'dinner'] as const)
        for (const [i, name] of names[slot].entries())
          await sql`insert into recipe (id,organization_id,created_by_user_id,name,slots) values (${`named-${slot}-${i}`},${householdId},${userId},${name},ARRAY[${slot}]::text[])`
    }
    try {
      emit(
        'real server accepts signed post-2FA session and rejects tampered cookie',
      )
      assert.throws(
        () => createConnection(443, 'example.com'),
        /REAL_STACK_NONLOCAL/,
      )
      emit('Node runtime blocks non-local sockets')
      await assert.rejects(
        new Promise((resolve, reject) => {
          const socket = createConnection(9, '127.0.0.1')
          socket.setTimeout(1000, () => {
            socket.destroy()
            reject(new Error('Proxy port check timed out'))
          })
          socket.on('connect', () => {
            socket.destroy()
            resolve(true)
          })
          socket.on('error', reject)
        }),
        { code: 'ECONNREFUSED' },
      )
      const scenarioPath = './selected.scenario.js'
      const scenario = await import(scenarioPath)
      await scenario.default({
        assert,
        browser,
        evaluate,
        wait,
        click,
        open,
        sql,
        userId,
        useSession,
        saved,
        householdsForUser,
        insertMembership,
        latestEmailOtp,
        withRecipeTableHidden,
        withSessionTableHidden,
        withSessionExpiry,
        withSessionUserChanged,
        seedDeterministicFixture,
        seedRecipes,
        emit,
        artifact,
      })
      const traffic = (await browser(['network', 'requests'])) as {
        requests: { url: string; status?: number }[]
      }
      const contacted = traffic.requests.filter(
        (r) => r.status && r.status < 400,
      )
      assert(contacted.length > 0)
      assert(
        contacted.every((r) =>
          ['localhost', '127.0.0.1'].includes(new URL(r.url).hostname),
        ),
      )
      emit('all successful app-tab requests stay on loopback', {
        count: contacted.length,
        origins: [...new Set(contacted.map((r) => new URL(r.url).origin))],
      })
    } catch (error) {
      results.push({ verdict: 'FAIL', error: String(error) })
      if (browserState.loaded)
        await browser([
          'screenshot',
          artifact.replace(/\.json$/, '-failure.png'),
        ]).catch(() => {})
      throw error
    } finally {
      await writeFile(
        artifact,
        JSON.stringify({ suite: 'real-stack', results }) + '\n',
      )
    }
  }
} finally {
  await Promise.all([sql.end(), db.$client.end()])
}
