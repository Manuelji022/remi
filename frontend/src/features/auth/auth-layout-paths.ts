import { getLocalizedPath } from '#/shared/i18n'

/** Routes drawn with `AuthLayout`: it has its own header instead of the site one. */
const AUTH_LAYOUT_PATHS = new Set([
  '/login',
  '/signup',
  '/forgot-password',
  '/reset-password',
  '/two-factor',
])

export function hasAuthLayout(pathname: string) {
  return AUTH_LAYOUT_PATHS.has(
    getLocalizedPath(pathname, 'en').replace(/(?<=.)\/$/, ''),
  )
}
