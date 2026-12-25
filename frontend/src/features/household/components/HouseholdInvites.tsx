import { useRef, useState } from 'react'
import type { FormEvent } from 'react'
import {
  Banner,
  Button,
  Card,
  Field,
  Input,
  TextLink,
  useToast,
} from '#/components/primitives'
import {
  HOUSEHOLD_INVITATION_DAYS,
  inviteSchema,
} from '#/features/household/household'
import type { HouseholdInvitation } from '#/features/household/household'
import { useI18n } from '#/shared/i18n'
import type { MessageKey } from '#/shared/i18n'
import { useHouseholdInvitations } from '../hooks/useHouseholdInvitations'

const DAY_MS = 24 * 60 * 60 * 1000

export function HouseholdInvites({
  householdId,
  memberCount,
  onHouseholdChanged,
}: {
  householdId: string
  memberCount: number
  /** The caller is no longer in the household on screen. */
  onHouseholdChanged: () => void
}) {
  const { t } = useI18n()
  const toast = useToast()
  const { invitations, loadFailed, reload, invite, cancel } =
    useHouseholdInvitations(householdId, memberCount)
  const inputRef = useRef<HTMLInputElement>(null)
  const pendingTitleRef = useRef<HTMLHeadingElement>(null)
  const [email, setEmail] = useState('')
  const [isInvalid, setIsInvalid] = useState(false)
  const [error, setError] = useState<MessageKey | null>(null)
  const [isSending, setIsSending] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (isSending) return
    setError(null)
    const parsed = inviteSchema.safeParse({ email })
    if (!parsed.success) {
      setIsInvalid(true)
      inputRef.current?.focus()
      return
    }
    setIsSending(true)
    try {
      const failure = await invite(parsed.data.email)
      if (failure === 'household.invite.householdChanged') {
        // A toast, so it outlives this view when the page changes household.
        toast({ message: t(failure), tone: 'error' })
        onHouseholdChanged()
        return
      }
      if (failure) {
        setError(failure)
        return
      }
      setEmail('')
      toast({ message: t('household.invite.sent'), tone: 'success' })
    } finally {
      setIsSending(false)
    }
  }

  async function handleCancel(id: string) {
    if (!(await cancel(id))) {
      toast({ message: t('household.invite.cancelError'), tone: 'error' })
      return
    }
    // The row and its button are gone: keep the focus in the section.
    ;(invitations.length > 1 ? pendingTitleRef : inputRef).current?.focus()
    toast({ message: t('household.invite.cancelled'), tone: 'success' })
  }

  return (
    <Card as="section" aria-labelledby="household-invite">
      <h2 className="household-section-title" id="household-invite">
        {t('household.invite.title')}
      </h2>
      <p className="household-section-copy">
        {t('household.invite.copy', { count: HOUSEHOLD_INVITATION_DAYS })}
      </p>
      <form className="household-form" noValidate onSubmit={submit}>
        {error && (
          <Banner announce tone="error">
            {t(error)}
          </Banner>
        )}
        <Field
          error={isInvalid ? t('household.invite.invalidEmail') : undefined}
          label={t('household.invite.email')}
        >
          <Input
            ref={inputRef}
            autoCapitalize="none"
            autoComplete="off"
            enterKeyHint="send"
            name="inviteEmail"
            onChange={(event) => {
              setEmail(event.target.value)
              setIsInvalid(false)
              setError(null)
            }}
            readOnly={isSending}
            spellCheck={false}
            type="email"
            value={email}
          />
        </Field>
        <div className="household-form-actions">
          <Button pending={isSending} type="submit" variant="brand">
            {t('household.invite.send')}
          </Button>
        </div>
      </form>
      {loadFailed && (
        <Banner
          announce
          className="household-pending-invitations"
          tone="error"
          action={
            <TextLink onClick={reload} variant="standalone">
              {t('error.retry')}
            </TextLink>
          }
        >
          {t('household.invite.loadError')}
        </Banner>
      )}
      {invitations.length > 0 && (
        <div className="household-pending-invitations">
          <h3
            className="household-subsection-title"
            id="household-pending"
            ref={pendingTitleRef}
            tabIndex={-1}
          >
            {t('household.invite.pending')}
          </h3>
          <ul className="household-members" aria-labelledby="household-pending">
            {invitations.map((invitation) => (
              <PendingInvitation
                invitation={invitation}
                key={invitation.id}
                onCancel={handleCancel}
              />
            ))}
          </ul>
        </div>
      )}
    </Card>
  )
}

function PendingInvitation({
  invitation,
  onCancel,
}: {
  invitation: HouseholdInvitation
  onCancel: (id: string) => Promise<void>
}) {
  const { t } = useI18n()
  const [isCancelling, setIsCancelling] = useState(false)
  const days = Math.ceil(
    (Date.parse(invitation.expiresAt) - Date.now()) / DAY_MS,
  )
  const count = Math.max(days, 1)

  return (
    <li className="household-member">
      <span className="household-member-identity">
        <span className="household-member-name">{invitation.email}</span>
        <span className="household-member-email">
          {t(`household.invite.expires.${count === 1 ? 'one' : 'other'}`, {
            count,
          })}
          {' · '}
          {t('household.invite.invitedBy', { name: invitation.invitedBy })}
        </span>
      </span>
      <Button
        aria-label={t('household.invite.cancelLabel', {
          email: invitation.email,
        })}
        onClick={async () => {
          setIsCancelling(true)
          try {
            await onCancel(invitation.id)
          } finally {
            setIsCancelling(false)
          }
        }}
        pending={isCancelling}
        size="sm"
        variant="ghost"
      >
        {t('common.cancel')}
      </Button>
    </li>
  )
}
