import { getLocalizedPath } from '#/shared/i18n'

/** The weekly planner: the header does not link to the page it is on. */
export function isPlannerPath(pathname: string) {
  return (
    getLocalizedPath(pathname, 'en').replace(/(?<=.)\/$/, '') ===
    '/weekly-menu-planner'
  )
}
