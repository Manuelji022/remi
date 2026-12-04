import { useId, useState } from 'react'
import { MenuItem, useToast } from '#/components/primitives'
import { authClient } from '#/features/auth/auth-client'
import { useI18n } from '#/shared/i18n'
import type { Locale, MessageKey } from '#/shared/i18n'

const emailLanguages: ReadonlyArray<{ value: Locale; label: MessageKey }> = [
  { value: 'en', label: 'header.languageEn' },
  { value: 'es', label: 'header.languageEs' },
]

/** The language of the emails Remi sends, saved on the account. It does not
 *  change the language of the page. Legacy accounts have none checked. */
export function EmailLanguageMenuGroup({
  preferredLocale,
}: {
  preferredLocale: string | null | undefined
}) {
  const { t } = useI18n()
  const toast = useToast()
  const labelId = useId()
  const [isSaving, setIsSaving] = useState(false)

  async function save(value: Locale) {
    if (value === preferredLocale) return
    setIsSaving(true)

    let saved = false
    try {
      const result = await authClient.updateUser({ preferredLocale: value })
      saved = !result.error
    } catch {
      saved = false
    }

    setIsSaving(false)
    toast({
      id: 'email-language',
      message: t(saved ? 'nav.emailLanguageSaved' : 'nav.emailLanguageError'),
      tone: saved ? 'success' : 'error',
    })
  }

  return (
    <div aria-labelledby={labelId} role="group">
      <div className="menu-header" id={labelId}>
        {t('nav.emailLanguage')}
      </div>
      {emailLanguages.map(({ value, label }) => (
        <MenuItem
          checked={preferredLocale === value}
          disabled={isSaving}
          key={value}
          onSelect={() => void save(value)}
        >
          {t(label)}
        </MenuItem>
      ))}
    </div>
  )
}
