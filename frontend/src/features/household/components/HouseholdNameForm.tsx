import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Banner, Button, Field, Input } from '#/components/primitives'
import { HOUSEHOLD_NAME_MAX } from '#/features/household/household'
import { useI18n } from '#/shared/i18n'

/** Names a household: creates one, or renames it when `onCancel` is given. */
export function HouseholdNameForm({
  initialName = '',
  onSubmit,
  onCancel,
}: {
  initialName?: string
  onSubmit: (name: string) => Promise<void>
  onCancel?: () => void
}) {
  const { t } = useI18n()
  const inputRef = useRef<HTMLInputElement>(null)
  const [name, setName] = useState(initialName)
  const [isMissing, setIsMissing] = useState(false)
  const [saveFailed, setSaveFailed] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const isRename = Boolean(onCancel)

  // Opening the rename form is a request to type in it.
  useEffect(() => {
    if (isRename) inputRef.current?.focus()
  }, [isRename])

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (isSaving) return
    const trimmed = name.trim()
    if (!trimmed) {
      setIsMissing(true)
      inputRef.current?.focus()
      return
    }
    setIsSaving(true)
    setSaveFailed(false)
    try {
      await onSubmit(trimmed)
    } catch {
      setSaveFailed(true)
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <form className="household-form" noValidate onSubmit={submit}>
      {saveFailed && (
        <Banner announce tone="error">
          {t('household.saveError')}
        </Banner>
      )}
      <Field
        error={isMissing ? t('household.nameMissing') : undefined}
        label={t('household.name')}
      >
        <Input
          ref={inputRef}
          autoComplete="off"
          enterKeyHint="done"
          maxLength={HOUSEHOLD_NAME_MAX}
          name="householdName"
          onChange={(event) => {
            setName(event.target.value)
            setIsMissing(false)
          }}
          placeholder={t('household.namePlaceholder')}
          readOnly={isSaving}
          value={name}
        />
      </Field>
      <div className="household-form-actions">
        <Button pending={isSaving} type="submit" variant="brand">
          {t(isRename ? 'household.save' : 'household.create')}
        </Button>
        {onCancel && (
          <Button disabled={isSaving} onClick={onCancel} variant="ghost">
            {t('common.cancel')}
          </Button>
        )}
      </div>
    </form>
  )
}
