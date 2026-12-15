import { useRef, useState } from 'react'
import { Badge, Button, Card, PageHeader } from '#/components/primitives'
import type { Household } from '#/features/household/household'
import { useI18n } from '#/shared/i18n'
import { HouseholdNameForm } from './HouseholdNameForm'

export function HouseholdDetails({
  household,
  onRename,
}: {
  household: Household
  onRename: (name: string) => Promise<void>
}) {
  const { t } = useI18n()
  const editRef = useRef<HTMLButtonElement>(null)
  const [isEditing, setIsEditing] = useState(false)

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
            aria-expanded={isEditing}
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
            onCancel={close}
            onSubmit={async (name) => {
              await onRename(name)
              close()
            }}
          />
        </Card>
      )}
      <Card as="section" aria-labelledby="household-members">
        <h2 className="household-section-title" id="household-members">
          {t('household.members')}
        </h2>
        <ul className="household-members">
          {household.members.map((member) => (
            <li className="household-member" key={member.userId}>
              <span className="household-member-identity">
                <span className="household-member-name">{member.name}</span>
                <span className="household-member-email">{member.email}</span>
              </span>
              {member.role === 'owner' && (
                <Badge tone="success">{t('household.owner')}</Badge>
              )}
            </li>
          ))}
        </ul>
      </Card>
    </>
  )
}
