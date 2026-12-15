import { useNavigate } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import {
  Banner,
  Button,
  Card,
  EmptyState,
  PageHeader,
  useToast,
} from '#/components/primitives'
import {
  acceptHouseholdInvitation,
  declineHouseholdInvitation,
} from '#/features/household/functions'
import { HOUSEHOLD_ERROR } from '#/features/household/household'
import type {
  Household,
  ReceivedInvitation,
} from '#/features/household/household'
import { pathAfterSignIn } from '#/features/onboarding/path-after-sign-in'
import { getLocalizedPath, useI18n } from '#/shared/i18n'
import type { MessageKey } from '#/shared/i18n'
import { HouseholdPending } from '../components/HouseholdPending'
import { useReceivedInvitation } from '../hooks/useReceivedInvitation'
import { clearPendingInvitation } from '../pending-invitation'
import '../components/household.css'

/** The errors that mean this link leads nowhere for this account. */
const UNAVAILABLE = new Set<string>([
  HOUSEHOLD_ERROR.invitationNotFound,
  HOUSEHOLD_ERROR.invitationExpired,
  HOUSEHOLD_ERROR.invitationClosed,
])

export function InvitationPage({ invitationId }: { invitationId: string }) {
  const { locale, t } = useI18n()
  const navigate = useNavigate()
  const { result, reload } = useReceivedInvitation(invitationId)

  // Where signing in would lead: a new account still gets its onboarding.
  const carryOn = async () =>
    navigate({ to: getLocalizedPath(await pathAfterSignIn(), locale) })

  // The visitor got here: signing in no longer has to bring them.
  useEffect(() => clearPendingInvitation(), [])

  if (!result) return <HouseholdPending />
  if ('invitation' in result) {
    return <InvitationDetails {...result} onRefused={reload} />
  }

  const unavailable = UNAVAILABLE.has(result.error)
  return (
    <main id="main">
      <EmptyState
        variant="page"
        headingLevel={1}
        role="alert"
        title={t(
          unavailable ? 'household.invitation.unavailableTitle' : 'error.title',
        )}
        action={
          unavailable ? (
            <Button variant="brand" size="lg" onClick={() => void carryOn()}>
              {t('household.invitation.toPlanner')}
            </Button>
          ) : (
            <Button variant="brand" size="lg" onClick={reload}>
              {t('error.retry')}
            </Button>
          )
        }
      >
        <p>
          {t(
            unavailable ? 'household.invitation.unavailableBody' : 'error.body',
          )}
        </p>
      </EmptyState>
    </main>
  )
}

function InvitationDetails({
  invitation,
  household,
  onRefused,
}: {
  invitation: ReceivedInvitation
  household: Household
  /** Reads again: the invitation or the reader's household has changed. */
  onRefused: () => void
}) {
  const { locale, t } = useI18n()
  const toast = useToast()
  const navigate = useNavigate()
  const [pending, setPending] = useState<'accept' | 'decline' | null>(null)
  const [error, setError] = useState<MessageKey | null>(null)
  const { householdName } = invitation

  async function answer(kind: 'accept' | 'decline') {
    if (pending) return
    const accepting = kind === 'accept'
    setPending(kind)
    setError(null)
    try {
      const request = accepting
        ? acceptHouseholdInvitation
        : declineHouseholdInvitation
      await request({ data: { id: invitation.id } })
      toast({
        message: t(
          accepting
            ? 'household.invitation.joined'
            : 'household.invitation.declined',
          { name: householdName },
        ),
        tone: 'success',
      })
      // Every page loads its data when it mounts, so the new household's
      // recipes and menus are read from scratch.
      const next = accepting ? '/weekly-menu-planner' : await pathAfterSignIn()
      await navigate({ to: getLocalizedPath(next, locale), replace: true })
    } catch (failure) {
      setPending(null)
      const code = failure instanceof Error ? failure.message : ''
      // The reloaded card explains this one itself.
      if (code !== HOUSEHOLD_ERROR.alreadyInHousehold) {
        setError(
          code === HOUSEHOLD_ERROR.full
            ? 'household.invitation.full'
            : 'household.invitation.failed',
        )
      }
      onRefused()
    }
  }

  // Only someone alone in their household can bring it along.
  const shares = household.members.length > 1

  return (
    <main className="household-page" id="main">
      <PageHeader
        eyebrow={t('household.eyebrow')}
        title={t('household.invitation.title', { name: householdName })}
        description={t('household.invitation.from', {
          name: invitation.invitedBy,
          household: householdName,
        })}
      />
      {error && (
        <Banner announce tone="error">
          {t(error)}
        </Banner>
      )}
      <Card className="household-invitation">
        {shares ? (
          <p>
            {t(
              household.role === 'owner'
                ? 'household.invitation.ownerFirst'
                : 'household.invitation.leaveFirst',
              { name: household.name },
            )}
          </p>
        ) : (
          <Consequences invitation={invitation} household={household} />
        )}
        <div className="household-form-actions">
          {shares ? (
            <Button to="/household" variant="brand">
              {t('household.invitation.toHousehold')}
            </Button>
          ) : (
            <Button
              disabled={pending === 'decline'}
              onClick={() => void answer('accept')}
              pending={pending === 'accept'}
              variant="brand"
            >
              {t('household.invitation.accept')}
            </Button>
          )}
          <Button
            disabled={pending === 'accept'}
            onClick={() => void answer('decline')}
            pending={pending === 'decline'}
            variant="ghost"
          >
            {t('household.invitation.decline')}
          </Button>
        </div>
      </Card>
    </main>
  )
}

/** What accepting moves and deletes, for someone alone in their household. */
function Consequences({
  invitation: { householdName, recipesToMove, menusToDiscard },
  household,
}: {
  invitation: ReceivedInvitation
  household: Household
}) {
  const { t } = useI18n()
  const plural = (count: number) => (count === 1 ? 'one' : 'other')
  // Accepting also deletes a household its reader named.
  const losesHousehold = household.kind === 'household'

  return (
    <>
      {recipesToMove > 0 && (
        <p>
          {t(`household.invitation.recipes.${plural(recipesToMove)}`, {
            count: recipesToMove,
            name: householdName,
          })}
        </p>
      )}
      {menusToDiscard > 0 && (
        <p>{t(`household.invitation.menus.${plural(menusToDiscard)}`)}</p>
      )}
      {losesHousehold && (
        <p>{t('household.invitation.ownDeleted', { name: household.name })}</p>
      )}
      {(menusToDiscard > 0 || losesHousehold) && (
        <p>{t('household.invitation.irreversible')}</p>
      )}
    </>
  )
}
