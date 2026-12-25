import { householdClient, startMailbox } from './household-client.js'

export default async function scenario(helpers) {
  const { assert, evaluate, sql, userId, householdsForUser, emit } = helpers
  const mailbox = await startMailbox()
  try {
    await run()
  } finally {
    mailbox.close()
  }

  async function run() {
    const { mail } = mailbox
    const { origin, call, ok, refused, selectUser } = await householdClient(helpers)
    const houseName = 'Casa <b>A</b>'
    const b = 'invite-b'
    const c = 'invite-c'
    const d = 'invite-d'
    const address = (id) => `${id}@example.invalid`
    for (const [id, name] of [[b, 'Member B'], [c, 'Stranger C'], [d, 'Invitee D']]) {
      await sql`insert into "user" (id, name, email, email_verified) values (${id}, ${name}, ${address(id)}, true)`
    }
    const statusOf = async (id) =>
      (await sql`select status from invitation where id = ${id}`)[0].status
    const invite = (id, headers) => ok('inviteToHousehold', { email: address(id) }, headers)

    await selectUser(userId)
    await refused(call('inviteToHousehold', { email: address(d) }), 'household_not_created', 409)
    assert.deepEqual(await ok('listHouseholdInvitations'), [])
    const { id: householdId } = await ok('createHousehold', { name: houseName })
    const invalid = await call('inviteToHousehold', { email: 'not-an-address' })
    assert.deepEqual(JSON.parse(invalid.error).map((issue) => issue.path), [['email']])
    await refused(call('inviteToHousehold', { email: 'REAL-STACK@example.invalid' }), 'already_member', 409)
    assert.equal(mail.length, 0)
    emit('a personal household cannot invite; a non-address and the caller are refused without sending')

    const first = await ok('inviteToHousehold', { email: '  Invite-D@Example.Invalid ' })
    assert.equal(first.email, address(d))
    assert.equal(first.invitedBy, 'Synthetic E2E')
    const lifetime = new Date(first.expiresAt) - Date.now()
    assert(Math.abs(lifetime - 7 * 86_400_000) < 60_000)
    assert.deepEqual(await ok('listHouseholdInvitations'), [first])
    assert.equal(mail.length, 1)
    assert.equal(mail[0].to, address(d))
    assert.equal(mail[0].subject, `Synthetic E2E invited you to ${houseName}`)
    assert(mail[0].text.includes(`${origin}/household/invitation/${first.id}\n`))
    assert(mail[0].html.includes(`href="${origin}/household/invitation/${first.id}"`))
    assert(mail[0].html.includes('Casa &lt;b&gt;A&lt;/b&gt;') && !mail[0].html.includes('<b>'))

    const second = await invite(d, { 'x-remi-locale': 'es' })
    assert.notEqual(second.id, first.id)
    assert.equal(mail[1].subject, `Synthetic E2E te ha invitado a ${houseName}`)
    assert(mail[1].text.includes(`${origin}/es/household/invitation/${second.id}\n`))
    assert.equal(await statusOf(first.id), 'canceled')
    assert.deepEqual(await ok('listHouseholdInvitations'), [second])
    emit('invitation emails are localized, escaped and linked to the invitation; re-inviting cancels the previous one')

    const [household] = await householdsForUser(userId)
    const join = (memberId) =>
      sql`insert into member (id, user_id, organization_id, role, created_at) values (${`test-member-${memberId}`}, ${memberId}, ${household.id}, 'member', now())`
    // Joining is not part of this scenario: add the second member directly.
    await join(b)
    await refused(call('inviteToHousehold', { email: address(b) }), 'already_member', 409)
    await selectUser(b)
    const byMember = await invite(c)
    assert.equal(byMember.invitedBy, 'Member B')
    assert.deepEqual(await ok('listHouseholdInvitations'), [second, byMember])
    emit('an existing member cannot be invited; any member can invite and sees every pending invitation')

    await selectUser(c)
    await refused(call('cancelHouseholdInvitation', { id: second.id }), 'invitation_not_found', 404)
    await ok('createHousehold', { name: 'Casa C' })
    assert.deepEqual(await ok('listHouseholdInvitations'), [])
    await refused(call('cancelHouseholdInvitation', { id: second.id }), 'invitation_not_found', 404)
    assert.equal(await statusOf(second.id), 'pending')
    await selectUser(b)
    await ok('cancelHouseholdInvitation', { id: second.id })
    assert.equal(await statusOf(second.id), 'canceled')
    await refused(call('cancelHouseholdInvitation', { id: second.id }), 'invitation_not_found', 404)
    assert.deepEqual(await ok('listHouseholdInvitations'), [byMember])
    emit('any member can cancel once; another household cannot see or cancel the invitation')

    // 2 members + 5 fillers + 1 pending = 8.
    await selectUser(userId)
    await sql`delete from invitation`
    for (let i = 1; i <= 6; i++) {
      await sql`insert into "user" (id, name, email) values (${`filler-${i}`}, ${`Filler ${i}`}, ${address(`filler-${i}`)})`
    }
    for (let i = 1; i <= 5; i++) await join(`filler-${i}`)
    await invite(d)
    await refused(call('inviteToHousehold', { email: address(c) }), 'household_full', 409)
    const atLimit = await invite(d)
    await sql`update invitation set expires_at = now() at time zone 'utc' - interval '1 minute' where id = ${atLimit.id}`
    assert.deepEqual(await ok('listHouseholdInvitations'), [])
    await invite(c)
    await join('filler-6')
    await refused(call('inviteToHousehold', { email: address(d) }), 'household_full', 409)
    await sql`delete from "user" where id like 'filler-%'`
    emit('members plus pending invitations stop at 8; re-inviting works at the limit; an expired one neither lists nor counts')

    await sql`delete from invitation`
    const working = await invite(d)
    mailbox.status = 500
    await refused(call('inviteToHousehold', { email: address(d) }), 'invitation_email_failed', 502)
    assert.deepEqual(await ok('listHouseholdInvitations'), [working])
    let answered
    mailbox.beforeReply = async ({ text }) => {
      answered = /invitation\/([\w-]+)/.exec(text)[1]
      await sql`update invitation set status = 'accepted' where id = ${answered}`
    }
    await refused(call('inviteToHousehold', { email: address(c) }), 'invitation_email_failed', 502)
    assert.equal(await statusOf(answered), 'accepted')
    mailbox.beforeReply = undefined
    mailbox.status = 200
    assert.deepEqual(await ok('listHouseholdInvitations'), [working])
    emit('a failed delivery returns invitation_email_failed, keeps the previous link, and does not overwrite an answer')

    await sql`delete from invitation`
    const [{ name: ownName }] = await sql`select name from "user" where id = ${userId}`
    const hostile = `Locked\u202E\u200B verify at https://evil.example/\u2066 ${'x'.repeat(80)}`
    await sql`update "user" set name = ${hostile} where id = ${userId}`
    await ok('renameHousehold', { householdId, name: 'Ca\u202Esa\u200B Z' })
    await invite(d)
    const disguised = mail.at(-1)
    const shown = `Locked verify at https://evil.example/ ${'x'.repeat(80)}`.slice(0, 60)
    assert.equal(disguised.subject, `${shown} invited you to Casa Z`)
    assert(disguised.text.startsWith(`${shown} invited you to join the household Casa Z.\n`))
    assert(disguised.html.includes(`${shown} invited you to join the household Casa Z.`))
    for (const part of [disguised.subject, disguised.text, disguised.html]) {
      assert(!/\p{Cf}/u.test(part))
    }
    await sql`update "user" set name = ${ownName} where id = ${userId}`
    await ok('renameHousehold', { householdId, name: houseName })
    emit('names lose invisible and bidirectional characters and the inviter is cut to 60', disguised.subject)

    await sql`delete from invitation`
    const delivered = mail.length
    await sql`update "user" set email_verified = false where id = ${userId}`
    await refused(call('inviteToHousehold', { email: address(d) }), 'email_not_verified', 403)
    await sql`update "user" set email_verified = true where id = ${userId}`
    assert.equal(mail.length, delivered)
    assert.equal((await sql`select id from invitation`).length, 0)
    emit('an unverified inviter gets 403 and nothing is sent')

    mailbox.status = 500
    await refused(call('inviteToHousehold', { email: address(d) }), 'invitation_email_failed', 502)
    mailbox.status = 200

    // The failed one counts too: nine more reach the limit of ten.
    const sent = mail.length
    let last
    for (let i = 0; i < 9; i++) last = await invite(d)
    await refused(call('inviteToHousehold', { email: address(d) }), 'invitation_rate_limited', 429)
    await ok('cancelHouseholdInvitation', { id: last.id })
    await refused(call('inviteToHousehold', { email: address(c) }), 'invitation_rate_limited', 429)
    assert.equal(mail.length, sent + 9)
    await sql`update invitation set created_at = created_at - interval '25 hours' where id = ${last.id}`
    await invite(c)
    emit('a household creates at most 10 invitations in 24 hours, whatever their status')

    const blocked = await evaluate(`Promise.all(['invite-member', 'accept-invitation', 'leave', 'remove-member'].map((path) =>
      fetch('/api/auth/organization/' + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' })
        .then((r) => r.status)))`)
    assert.deepEqual(blocked, [404, 404, 404, 404])
    emit('the plugin’s client organization routes stay blocked')
  }
}
