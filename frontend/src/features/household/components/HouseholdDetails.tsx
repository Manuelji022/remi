import { useEffect, useRef, useState } from 'react'
import { Button, Card, PageHeader } from '#/components/primitives'
import type { Household } from '#/features/household/household'
import { useI18n } from '#/shared/i18n'
import { HouseholdInvites } from './HouseholdInvites'
import { HouseholdMembers } from './HouseholdMembers'
import { HouseholdNameForm } from './HouseholdNameForm'

export function HouseholdDetails({
  household,
  userId,
  takeFocus,
  onRename,
  onCancelRename,
  onLeave,
  onRemove,
  onHouseholdChanged,
}: {
  household: Household
  userId: string
  /** The create form had the focus and is gone. */
  takeFocus: boolean
  onRename: (name: string) => Promise<boolean>
  onCancelRename: () => void
  onLeave: () => Promise<string | null>
  onRemove: (userId: string) => Promise<string | null>
  onHouseholdChanged: () => void
}) {
  const { t } = useI18n()
  const editRef = useRef<HTMLButtonElement>(null)
  const [isEditing, setIsEditing] = useState(false)

  useEffect(() => {
    if (takeFocus) editRef.current?.focus()
  }, [takeFocus])

  function close() {
    setIsEditing(false)
    editRef.current?.focus()
  }

  return (
    <>
      <PageHeader
        eyebrow={t('household.eyebrow')}
        title={household.name}
        actions={
          <Button
            ref={editRef}
            aria-label={t('household.rename')}
            icon="edit"
            iconOnly
            onClick={() => setIsEditing(true)}
          />
        }
      />
      {isEditing && (
        <Card>
          <HouseholdNameForm
            initialName={household.name}
            onCancel={() => {
              onCancelRename()
              close()
            }}
            onSubmit={async (name) => {
              if (await onRename(name)) close()
            }}
          />
        </Card>
      )}
      <HouseholdMembers
        household={household}
        userId={userId}
        onLeave={onLeave}
        onRemove={onRemove}
      />
      <HouseholdInvites
        householdId={household.id}
        memberCount={household.members.length}
        onHouseholdChanged={onHouseholdChanged}
      />
    </>
  )
}
