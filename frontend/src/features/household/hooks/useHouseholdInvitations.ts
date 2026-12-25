import { useEffect, useRef, useState } from 'react'
import {
  cancelHouseholdInvitation,
  inviteToHousehold,
  listHouseholdInvitations,
} from '#/features/household/functions'
import { HOUSEHOLD_ERROR } from '#/features/household/household'
import type { HouseholdInvitation } from '#/features/household/household'
import { useI18n } from '#/shared/i18n'
import type { MessageKey } from '#/shared/i18n'

const INVITE_ERRORS: Partial<Record<string, MessageKey>> = {
  [HOUSEHOLD_ERROR.alreadyMember]: 'household.invite.alreadyMember',
  [HOUSEHOLD_ERROR.full]: 'household.invite.full',
  [HOUSEHOLD_ERROR.rateLimited]: 'household.invite.rateLimited',
  [HOUSEHOLD_ERROR.emailNotVerified]: 'household.invite.emailNotVerified',
  [HOUSEHOLD_ERROR.emailFailed]: 'household.invite.emailFailed',
  [HOUSEHOLD_ERROR.memberNotFound]: 'household.invite.householdChanged',
}

const errorCode = (error: unknown) =>
  error instanceof Error ? error.message : ''

/** The household's pending invitations, and the actions on them. A departing
 *  member's invitations are cancelled, so they are read again when
 *  `memberCount` changes. */
export function useHouseholdInvitations(
  householdId: string,
  memberCount: number,
) {
  const { locale } = useI18n()
  const [invitations, setInvitations] = useState<HouseholdInvitation[]>([])
  const [loadFailed, setLoadFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  // Only the newest load applies.
  const latestLoad = useRef(0)

  useEffect(() => {
    const load = ++latestLoad.current

    void listHouseholdInvitations()
      .then((loaded) => {
        if (load !== latestLoad.current) return
        setInvitations(loaded)
        setLoadFailed(false)
      })
      .catch(() => {
        if (load === latestLoad.current) setLoadFailed(true)
      })
  }, [attempt, memberCount])

  const reload = () => setAttempt((current) => current + 1)

  /** Resolves to the message of what went wrong, or null once sent. */
  async function invite(email: string): Promise<MessageKey | null> {
    try {
      await inviteToHousehold({
        data: { householdId, email },
        headers: { 'x-remi-locale': locale },
      })
      return null
    } catch (error) {
      return INVITE_ERRORS[errorCode(error)] ?? 'household.invite.failed'
    } finally {
      reload()
    }
  }

  /** True once the invitation is no longer pending. */
  async function cancel(id: string) {
    try {
      await cancelHouseholdInvitation({ data: { id } })
    } catch (error) {
      // Already answered or cancelled elsewhere: it is gone all the same.
      if (errorCode(error) !== HOUSEHOLD_ERROR.invitationNotFound) return false
    }
    // A load started before this would bring the row back.
    latestLoad.current += 1
    setInvitations((current) => current.filter((item) => item.id !== id))
    reload()
    return true
  }

  return { invitations, loadFailed, reload, invite, cancel }
}
