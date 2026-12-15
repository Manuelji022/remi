import { useEffect, useState } from 'react'
import { Banner, TextLink } from '#/components/primitives'
import { listReceivedInvitations } from '#/features/household/functions'
import type { ReceivedInvitation } from '#/features/household/household'
import { useI18n } from '#/shared/i18n'
import { invitationPath } from '../pending-invitation'
import './household.css'

/** The invitations waiting for the signed-in user. Nothing, and no space,
 *  until there is one. */
export function InvitationBanner({ userId }: { userId: string }) {
  const { t } = useI18n()
  const [invitations, setInvitations] = useState<ReceivedInvitation[]>([])

  useEffect(() => {
    let cancelled = false

    void listReceivedInvitations()
      .then((loaded) => {
        if (!cancelled) setInvitations(loaded)
      })
      // The emailed link still works: the planner does not report this.
      .catch(() => {})

    return () => {
      cancelled = true
    }
  }, [userId])

  return invitations.map((invitation) => (
    <Banner
      action={
        <TextLink to={invitationPath(invitation.id)}>
          {t('household.invitation.view')}
        </TextLink>
      }
      announce
      className="planner-banner household-banner"
      key={invitation.id}
      tone="info"
    >
      {t('household.invitation.banner', {
        name: invitation.invitedBy,
        household: invitation.householdName,
      })}
    </Banner>
  ))
}
