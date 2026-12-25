import { useNavigate } from '@tanstack/react-router'
import { useToast } from '#/components/primitives'
import { authClient } from '#/features/auth/auth-client'
import { clearPendingInvitation } from '#/features/household/pending-invitation'
import { getLocalizedPath, useI18n } from '#/shared/i18n'

export function useSignOut() {
  const navigate = useNavigate()
  const toast = useToast()
  const { locale, t } = useI18n()

  return async function signOut() {
    let signedOut = false
    try {
      const result = await authClient.signOut()
      signedOut = !result.error
    } catch {
      // Reported below, like an error response.
    }

    if (!signedOut) {
      toast({ id: 'sign-out', message: t('auth.logoutError'), tone: 'error' })
      return
    }

    clearPendingInvitation()
    await navigate({ to: getLocalizedPath('/', locale), replace: true })
  }
}
