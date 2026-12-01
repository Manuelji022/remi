import { getLocalizedPath } from '#/shared/i18n'

/** The marketing page: its header asks signed-out visitors to start. */
export function isLandingPath(pathname: string) {
  return getLocalizedPath(pathname, 'en') === '/'
}
