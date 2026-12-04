import { createAuthClient } from 'better-auth/react'
import {
  inferAdditionalFields,
  twoFactorClient,
} from 'better-auth/client/plugins'
import type { auth } from '#/features/auth/auth'
import type { Locale } from '#/shared/i18n'

export const authClient = createAuthClient({
  plugins: [inferAdditionalFields<typeof auth>(), twoFactorClient()],
})

/** Tells the server which language the page that triggers an email is in. */
export function localeFetchOptions(locale: Locale) {
  return { headers: { 'x-remi-locale': locale } }
}

/** Tab-scoped. Lets the code page name the address the code went to. */
export const OTP_EMAIL_STORAGE_KEY = 'remi:otpEmail'
