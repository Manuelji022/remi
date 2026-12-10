import { useRouterState } from '@tanstack/react-router'

const trimSlash = (pathname: string) => pathname.replace(/\/$/, '')

/** The location of the page on screen, not of one still loading. The router
 *  swaps the page by publishing its matches, and only marks the location
 *  resolved (and itself idle) after that page has rendered, so the matches say
 *  which of the two locations is showing. */
export function useRenderedLocation() {
  return useRouterState({
    select: (s) => {
      const page = s.matches.at(-1)
      return page && trimSlash(page.pathname) === trimSlash(s.location.pathname)
        ? s.location
        : (s.resolvedLocation ?? s.location)
    },
  })
}
