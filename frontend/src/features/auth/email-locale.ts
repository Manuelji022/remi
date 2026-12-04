import '@tanstack/react-start/server-only'

import { getLocalizedPath } from '#/shared/i18n/locale'
import { localeSchema } from '#/shared/i18n/messages'
import type { Locale } from '#/shared/i18n/messages'

export function resolveEmailLocale(user: object, headers?: Headers): Locale {
  const preference = localeSchema.safeParse(
    'preferredLocale' in user ? user.preferredLocale : undefined,
  )
  if (preference.success) return preference.data

  const requestLocale = localeSchema.safeParse(headers?.get('x-remi-locale'))
  return requestLocale.success ? requestLocale.data : 'en'
}

export function localizeResetPasswordUrl(url: string, locale: Locale): string {
  // Better Auth validates callback origins before sending and again on redemption.
  // Only change the locale of a known Remi page, keeping its origin and token flow.
  try {
    const verificationUrl = new URL(url)
    const callback = verificationUrl.searchParams.get('callbackURL')
    if (!callback) return url

    const destination = new URL(callback, verificationUrl.origin)
    if (!/^\/(?:en\/|es\/)?reset-password$/.test(destination.pathname))
      return url

    const pathname = getLocalizedPath(destination.pathname, locale)
    if (destination.pathname === pathname) return url

    // Keep relative callbacks relative, and preserve the original query and hash.
    const prefix = callback.slice(0, callback.search(/[?#]|$/))
    if (!prefix.endsWith(destination.pathname)) return url
    const localizedCallback =
      prefix.slice(0, -destination.pathname.length) +
      pathname +
      callback.slice(prefix.length)
    verificationUrl.searchParams.set('callbackURL', localizedCallback)
    return verificationUrl.toString()
  } catch {
    return url
  }
}
