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
    const { invoke, read, call, ok, refused, selectUser } = await householdClient(helpers)
    const week = '2030-01-07'
    const houseName = 'Casa A'
    const b = 'invite-b'
    const c = 'invite-c'
    const d = 'invite-d'
    const address = (id) => `${id}@example.invalid`
    for (const [id, name] of [[b, 'Invitee B'], [c, 'Stranger C'], [d, 'Invitee D']]) {
      await sql`insert into "user" (id, name, email, email_verified) values (${id}, ${name}, ${address(id)}, true)`
    }

    const recipes = async () =>
      (await read(invoke('recipes', 'listRecipes'))).map((recipe) => recipe.name).sort()
    const createRecipe = (name) =>
      read(invoke('recipes', 'createRecipe', { name, slots: ['lunch'], ingredients: [] }))
    const loadWeek = () => read(invoke('weekly-menu', 'loadWeeklyMenu', { weekStart: week }))
    const saveWeek = async (recipe) => {
      const { menu } = await loadWeek()
      menu.days.Monday.lunchRecipeId = recipe.id
      await read(invoke('weekly-menu', 'saveWeeklyMenu', menu))
    }
    const statusOf = async (id) =>
      (await sql`select status from invitation where id = ${id}`)[0].status
    const createRecipeAs = async (id, name) => {
      await selectUser(id)
      return createRecipe(name)
    }
    // Sends as A and returns the invitation, leaving A selected.
    const inviteAsA = async (email) => {
      await selectUser(userId)
      return ok('inviteToHousehold', { email })
    }

    await selectUser(userId)
    await ok('createHousehold', { name: houseName })
    await saveWeek(await createRecipe('A lunch'))
    const menuOfA = await loadWeek()
    await selectUser(b)
    const recipeOfB = await createRecipe('B lunch')
    await saveWeek(recipeOfB)
    const [personalB] = await householdsForUser(b)
    emit('A has a household, B has a recipe and a saved menu')

    // Only the invitee sees it
    const second = await inviteAsA(address(b))
    for (const who of [c, userId]) {
      await selectUser(who)
      assert.deepEqual(await ok('listReceivedInvitations'), [])
      for (const name of ['getReceivedInvitation', 'acceptHouseholdInvitation', 'declineHouseholdInvitation']) {
        for (const id of [second.id, 'missing']) {
          await refused(call(name, { id }), 'invitation_not_found', 404)
        }
      }
    }
    await selectUser(c)
    await refused(call('cancelHouseholdInvitation', { id: second.id }), 'invitation_not_found', 404)
    await sql`update "user" set email_verified = false where id = ${b}`
    await selectUser(b)
    assert.deepEqual(await ok('listReceivedInvitations'), [])
    await refused(call('acceptHouseholdInvitation', { id: second.id }), 'invitation_not_found', 404)
    await sql`update "user" set email_verified = true where id = ${b}`
    assert.equal(await statusOf(second.id), 'pending')
    emit('another user, or an unverified address, gets the same 404 as for a missing invitation')

    const received = {
      id: second.id, householdName: houseName, invitedBy: 'Synthetic E2E',
      expiresAt: second.expiresAt, recipesToMove: 1, menusToDiscard: 1,
    }
    assert.deepEqual(await ok('listReceivedInvitations'), [received])
    assert.deepEqual(await ok('getReceivedInvitation', { id: second.id }), received)
    emit('the invitee lists one invitation with recipesToMove=1 and menusToDiscard=1', { recipesToMove: 1, menusToDiscard: 1 })

    // Closed invitations
    await sql`update invitation set expires_at = now() at time zone 'utc' - interval '1 minute' where id = ${second.id}`
    assert.deepEqual(await ok('listReceivedInvitations'), [])
    for (const name of ['getReceivedInvitation', 'acceptHouseholdInvitation', 'declineHouseholdInvitation']) {
      await refused(call(name, { id: second.id }), 'invitation_expired', 410)
    }
    await selectUser(userId)
    assert.deepEqual(await ok('listHouseholdInvitations'), [])

    const declined = await inviteAsA(address(b))
    await selectUser(b)
    await ok('declineHouseholdInvitation', { id: declined.id })
    assert.equal(await statusOf(declined.id), 'rejected')
    await refused(call('acceptHouseholdInvitation', { id: declined.id }), 'invitation_closed', 409)
    await refused(call('declineHouseholdInvitation', { id: declined.id }), 'invitation_closed', 409)

    const canceled = await inviteAsA(address(b))
    await ok('cancelHouseholdInvitation', { id: canceled.id })
    assert.equal(await statusOf(canceled.id), 'canceled')
    await refused(call('cancelHouseholdInvitation', { id: canceled.id }), 'invitation_not_found', 404)
    await selectUser(b)
    assert.deepEqual(await ok('listReceivedInvitations'), [])
    await refused(call('acceptHouseholdInvitation', { id: canceled.id }), 'invitation_closed', 409)
    emit('expired, declined and cancelled invitations cannot be accepted')

    // Refused accepts change nothing
    const pending = await inviteAsA(address(b))
    const dataOfB = async () => ({
      households: await householdsForUser(b),
      recipes: Array.from(await sql`select id, organization_id from recipe where created_by_user_id = ${b}`),
      menus: Array.from(await sql`select id from weekly_menu where organization_id = ${personalB.id}`),
    })
    const before = await dataOfB()
    await selectUser(b)
    await ok('createHousehold', { name: 'Casa B' })
    await sql`insert into "user" (id, name, email) values ('roommate', 'Roommate', 'roommate@example.invalid')`
    await sql`insert into member (id, user_id, organization_id, role, created_at) values ('roommate-member', 'roommate', ${personalB.id}, 'member', now())`
    await refused(call('acceptHouseholdInvitation', { id: pending.id }), 'already_in_household', 409)
    const [shared] = await ok('listReceivedInvitations')
    assert.deepEqual([shared.recipesToMove, shared.menusToDiscard], [0, 0])
    await sql`delete from "user" where id = 'roommate'`
    await sql`update organization set kind = 'personal', name = 'Invitee B' where id = ${personalB.id}`
    assert.deepEqual(await dataOfB(), before)
    emit('someone sharing a household gets 409 already_in_household')

    const [householdA] = await householdsForUser(userId)
    const atLimit = await inviteAsA(address(b))
    // 1 owner + 7 fillers = 8.
    for (let i = 1; i <= 7; i++) {
      await sql`insert into "user" (id, name, email) values (${`filler-${i}`}, ${`Filler ${i}`}, ${address(`filler-${i}`)})`
      await sql`insert into member (id, user_id, organization_id, role, created_at) values (${`filler-member-${i}`}, ${`filler-${i}`}, ${householdA.id}, 'member', now())`
    }
    await selectUser(b)
    await refused(call('acceptHouseholdInvitation', { id: atLimit.id }), 'household_full', 409)
    assert.deepEqual(await dataOfB(), before)
    assert.equal(await statusOf(atLimit.id), 'pending')
    await sql`delete from "user" where id like 'filler-%'`
    emit('a full household refuses an accept and nothing changes')

    // Accept, with a second invitation to the same address still open
    await sql`insert into invitation select (jsonb_populate_record(i, '{"id":"twin"}')).* from invitation i where id = ${atLimit.id}`
    await selectUser(b)
    const race = await evaluate(`(async () => {
      const { acceptHouseholdInvitation } = await import('/src/features/household/functions.ts')
      const results = await Promise.allSettled([1, 2].map(() => acceptHouseholdInvitation({ data: { id: ${JSON.stringify(atLimit.id)} } })))
      return results.map((r) => r.status === 'fulfilled' ? { value: r.value } : { error: r.reason.message })
    })()`)
    assert.deepEqual(race.map((r) => r.error).filter(Boolean), ['invitation_closed'])
    const joined = race.find((r) => r.value).value
    assert.equal(await statusOf('twin'), 'canceled')
    assert.equal(joined.id, householdA.id)
    assert.equal(joined.role, 'member')
    assert.deepEqual(joined.members.map((m) => [m.userId, m.role]), [[userId, 'owner'], [b, 'member']])
    assert.deepEqual(await ok('getHousehold'), joined)
    await selectUser(userId)
    assert.deepEqual(await ok('getHousehold'), { ...joined, role: 'owner' })
    const together = ['A lunch', 'B lunch', 'Synthetic dinner', 'Synthetic lunch']
    assert.deepEqual(await recipes(), together)
    assert.deepEqual((await loadWeek()).menu, menuOfA.menu)
    await selectUser(b)
    assert.deepEqual(await recipes(), together)
    assert.deepEqual((await loadWeek()).menu, menuOfA.menu)
    assert.deepEqual(await dataOfB(), {
      households: await householdsForUser(b),
      recipes: [{ id: recipeOfB.id, organization_id: householdA.id }],
      menus: [],
    })
    assert.equal((await sql`select id from organization where id = ${personalB.id}`).length, 0)
    await refused(call('acceptHouseholdInvitation', { id: atLimit.id }), 'invitation_closed', 409)
    await selectUser(userId)
    await refused(call('inviteToHousehold', { email: address(b) }), 'already_member', 409)
    emit('concurrent accepts join once: both see both recipes and A’s menu, B’s menu and personal household are gone')

    // Member limits
    await selectUser(b)
    const sentByB = await ok('inviteToHousehold', { email: address(d) })
    assert.equal(sentByB.invitedBy, 'Invitee B')
    await refused(call('removeHouseholdMember', { userId }), 'not_owner', 403)
    await selectUser(userId)
    await refused(call('leaveHousehold', { householdId: householdA.id }), 'owner_cannot_leave', 409)
    await refused(call('removeHouseholdMember', { userId }), 'cannot_remove_self', 409)
    await refused(call('removeHouseholdMember', { userId: c }), 'member_not_found', 404)
    emit('any member can invite; the owner cannot leave or remove themselves; a member cannot remove')

    const assertDeparted = async (sentId) => {
      const households = await householdsForUser(b)
      assert.equal(households.length, 1)
      assert.notEqual(households[0].id, householdA.id)
      assert.deepEqual([households[0].kind, households[0].role], ['personal', 'owner'])
      assert.equal(await statusOf(sentId), 'canceled')
      await selectUser(b)
      assert.deepEqual(await recipes(), [])
      assert.equal((await loadWeek()).hasSavedMenu, false)
      await refused(call('cancelHouseholdInvitation', { id: sentId }), 'invitation_not_found', 404)
      await refused(call('inviteToHousehold', { email: address(c) }), 'household_not_created', 409)
      await selectUser(userId)
      assert.deepEqual(await recipes(), together)
      assert.deepEqual((await loadWeek()).menu, menuOfA.menu)
      assert.deepEqual((await ok('getHousehold')).members.map((m) => m.userId), [userId])
    }
    await selectUser(b)
    const left = await ok('leaveHousehold', { householdId: householdA.id })
    assert.deepEqual([left.kind, left.role, left.name, left.members.length], ['personal', 'owner', 'Invitee B', 1])
    await refused(call('leaveHousehold', { householdId: left.id }), 'owner_cannot_leave', 409)
    await refused(call('leaveHousehold', { householdId: householdA.id }), 'member_not_found', 404)
    await assertDeparted(sentByB.id)
    emit('a member who leaves gets an empty personal household; the data stays and their invitations are cancelled')

    const back = await inviteAsA(address(b))
    await selectUser(b)
    await ok('acceptHouseholdInvitation', { id: back.id })
    const sentAgain = await ok('inviteToHousehold', { email: address(d) })
    await selectUser(userId)
    const without = await ok('removeHouseholdMember', { userId: b })
    assert.deepEqual(without.members.map((m) => m.userId), [userId])
    await assertDeparted(sentAgain.id)
    emit('a removed member gets the same as one who left')

    // Alone in a named household
    const soloRecipe = await createRecipeAs(b, 'B solo')
    await saveWeek(soloRecipe)
    await ok('createHousehold', { name: 'Casa Solo' })
    const [solo] = await householdsForUser(b)
    const fromSolo = await ok('inviteToHousehold', { email: address(d) })
    const toSolo = await inviteAsA(address(b))
    await selectUser(b)
    await refused(call('leaveHousehold', { householdId: solo.id }), 'owner_cannot_leave', 409)
    const offer = await ok('getReceivedInvitation', { id: toSolo.id })
    assert.deepEqual([offer.recipesToMove, offer.menusToDiscard], [1, 1])
    const moved = await ok('acceptHouseholdInvitation', { id: toSolo.id })
    assert.equal(moved.id, householdA.id)
    assert.deepEqual(await recipes(), ['B solo', ...together].sort())
    assert.deepEqual((await loadWeek()).menu, menuOfA.menu)
    for (const rows of [
      await sql`select id from organization where id = ${solo.id}`,
      await sql`select id from weekly_menu where organization_id = ${solo.id}`,
      await sql`select id from invitation where id = ${fromSolo.id}`,
    ]) {
      assert.equal(rows.length, 0)
    }
    await selectUser(d)
    await refused(call('acceptHouseholdInvitation', { id: fromSolo.id }), 'invitation_not_found', 404)
    emit('someone alone in a named household brings their recipes; it is deleted with its menus and invitations')
  }
}
