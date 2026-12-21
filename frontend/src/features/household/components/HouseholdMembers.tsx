import { useEffect, useRef, useState } from 'react'
import {
  Badge,
  Banner,
  Button,
  Card,
  Dialog,
  DismissButton,
  useToast,
} from '#/components/primitives'
import { HOUSEHOLD_ERROR } from '#/features/household/household'
import type { Household, HouseholdMember } from '#/features/household/household'
import { useI18n } from '#/shared/i18n'
import type { MessageKey } from '#/shared/i18n'

export function HouseholdMembers({
  household,
  userId,
  onLeave,
  onRemove,
}: {
  household: Household
  userId: string
  /** Both resolve null once done, or the error's code. */
  onLeave: () => Promise<string | null>
  onRemove: (userId: string) => Promise<string | null>
}) {
  const { t } = useI18n()
  const toast = useToast()
  const titleRef = useRef<HTMLHeadingElement>(null)
  // The member to remove, or leaving; null while nothing is being confirmed.
  const [confirming, setConfirming] = useState<
    HouseholdMember | 'leave' | null
  >(null)
  const [isPending, setIsPending] = useState(false)
  const [error, setError] = useState<MessageKey | null>(null)
  const [removedCount, setRemovedCount] = useState(0)
  const isOwner = household.role === 'owner'

  // After the dialog closes: the removed row's button cannot take focus back.
  useEffect(() => {
    if (removedCount > 0) titleRef.current?.focus()
  }, [removedCount])

  async function confirm() {
    if (!confirming || isPending) return
    setIsPending(true)
    setError(null)
    try {
      if (confirming === 'leave') {
        const failure = await onLeave()
        if (failure !== null) {
          setError(
            failure === HOUSEHOLD_ERROR.ownerCannotLeave
              ? 'household.ownerCannotLeave'
              : 'household.leaveFailed',
          )
        }
      } else if ((await onRemove(confirming.userId)) === null) {
        setRemovedCount((count) => count + 1)
        toast({
          message: t('household.removed', { name: confirming.name }),
          tone: 'success',
        })
      } else {
        setError('household.removeFailed')
      }
    } finally {
      setIsPending(false)
      setConfirming(null)
    }
  }

  return (
    <Card as="section" aria-labelledby="household-members">
      <h2
        className="household-section-title"
        id="household-members"
        ref={titleRef}
        tabIndex={-1}
      >
        {t('household.members')}
      </h2>
      <ul className="household-members">
        {household.members.map((member) => (
          <li className="household-member" key={member.userId}>
            <span className="household-member-identity">
              <span className="household-member-name">{member.name}</span>
              <span className="household-member-email">{member.email}</span>
            </span>
            <span className="household-member-end">
              {member.role === 'owner' && (
                <Badge tone="success">{t('household.owner')}</Badge>
              )}
              {isOwner && member.userId !== userId && (
                <Button
                  aria-label={t('household.removeLabel', { name: member.name })}
                  onClick={() => setConfirming(member)}
                  size="sm"
                  variant="ghost"
                >
                  {t('household.remove')}
                </Button>
              )}
            </span>
          </li>
        ))}
      </ul>
      {error && (
        <Banner announce tone="error">
          {t(error)}
        </Banner>
      )}
      {/* An owner cannot leave: with others here or alone. */}
      {!isOwner && (
        <Button
          className="household-leave"
          onClick={() => setConfirming('leave')}
        >
          {t('household.leave')}
        </Button>
      )}
      {confirming && (
        <Dialog
          tone="destructive"
          title={
            confirming === 'leave'
              ? t('household.leaveTitle', { name: household.name })
              : t('household.removeTitle', { name: confirming.name })
          }
          description={t(
            confirming === 'leave'
              ? 'household.leaveBody'
              : 'household.removeBody',
          )}
          dismissDisabled={isPending}
          onDismiss={() => setConfirming(null)}
          actions={
            <>
              <DismissButton variant="secondary">
                {t('common.cancel')}
              </DismissButton>
              <Button
                onClick={() => void confirm()}
                pending={isPending}
                variant="danger"
              >
                {t(
                  confirming === 'leave'
                    ? 'household.leave'
                    : 'household.removeConfirm',
                )}
              </Button>
            </>
          }
        />
      )}
    </Card>
  )
}
