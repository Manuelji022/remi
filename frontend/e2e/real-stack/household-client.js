// Shared by the invitation scenarios: server function calls and a mail capture.
import { createServer } from 'node:http'

/** Stands in for the Resend API; run.sh points the SDK at this port. */
export async function startMailbox() {
  // `beforeReply` runs while the app is still waiting for the delivery.
  const mailbox = { mail: [], status: 200, beforeReply: undefined }
  const server = createServer((request, response) => {
    let body = ''
    request.on('data', (chunk) => (body += chunk))
    request.on('end', async () => {
      await mailbox.beforeReply?.(JSON.parse(body))
      if (mailbox.status === 200) mailbox.mail.push(JSON.parse(body))
      response.writeHead(mailbox.status, { 'content-type': 'application/json' })
      response.end(
        JSON.stringify(mailbox.status === 200 ? { id: 'captured' } : { name: 'application_error', message: 'Down' }),
      )
    })
  })
  await new Promise((resolve) =>
    server.listen(Number(new URL(process.env.RESEND_BASE_URL).port), '127.0.0.1', resolve),
  )
  mailbox.close = () => {
    server.closeAllConnections()
    server.close()
  }
  return mailbox
}

/** Runs `run` with a mail capture that is closed however it ends. */
export async function withMailbox(run) {
  const mailbox = await startMailbox()
  try {
    await run(mailbox)
  } finally {
    mailbox.close()
  }
}

export async function householdClient({ assert, browser, evaluate, useSession }) {
  const origin = new URL(process.env.BETTER_AUTH_URL).origin
  await browser(['open', `${origin}/api/auth/get-session`])
  // The JSON page has no Vite bootstrap. Load the app's client environment.
  await evaluate("import('/@vite/env').then(() => true)")
  // Server function errors do not carry the HTTP status, so read it from fetch.
  const invoke = (feature, name, data, headers) =>
    evaluate(`(async () => {
      const fn = (await import('/src/features/${feature}/functions.ts'))[${JSON.stringify(name)}]
      let status
      const observed = async (...args) => {
        const response = await fetch(...args)
        status = response.status
        return response
      }
      try { return { value: (await fn({ data: ${JSON.stringify(data)}, headers: ${JSON.stringify(headers)}, fetch: observed })) ?? null } }
      catch (error) { return { error: error.message, status } }
    })()`)
  const read = async (result) => {
    const { error, value } = await result
    assert.equal(error, undefined)
    return value
  }
  const call = async (name, data, headers) => {
    // Invitations name the household they are for: the caller's, unless given.
    if (name === 'inviteToHousehold') {
      const { value } = await invoke('household', 'getHousehold')
      data = { householdId: value.id, ...data }
    }
    return invoke('household', name, data, headers)
  }
  return {
    origin,
    invoke,
    read,
    call,
    ok: (name, data, headers) => read(call(name, data, headers)),
    refused: async (result, error, status) =>
      assert.deepEqual(await result, { error, status }),
    selectUser: async (id) => {
      await useSession(id)
      assert.equal(await evaluate("fetch('/api/auth/get-session').then(r => r.json()).then(s => s?.user.id)"), id)
    },
  }
}
