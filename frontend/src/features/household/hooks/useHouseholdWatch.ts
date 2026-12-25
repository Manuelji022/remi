import { useCallback, useEffect, useRef, useState } from 'react'
import { getHousehold } from '#/features/household/functions'

/** Notices that the user has moved to another household, by accepting or
 *  leaving in another tab, while this page still shows the old one. */
export function useHouseholdWatch() {
  const knownId = useRef<string>(undefined)
  const [revision, setRevision] = useState(0)
  const missedFirst = useRef(false)

  /** False once the household is another one, which also bumps `revision`.
   *  Rejects when it cannot be read. */
  const isSameHousehold = useCallback(async () => {
    const { id } = await getHousehold().catch((error: unknown) => {
      // What is on screen was loaded for a household this hook never saw.
      if (!knownId.current) missedFirst.current = true
      throw error
    })
    const isSame = knownId.current
      ? knownId.current === id
      : !missedFirst.current
    knownId.current = id
    if (!isSame) setRevision((current) => current + 1)
    return isSame
  }, [])

  useEffect(() => {
    let retry: number | undefined
    let stopped = false
    const check = () => {
      window.clearTimeout(retry)
      if (document.hidden) return
      // A failed check changes nothing; a save checks again. Until one has
      // succeeded, try again soon: the sooner the page reloads, the less it
      // can throw away.
      void isSameHousehold().catch(() => {
        if (stopped || knownId.current) return
        retry = window.setTimeout(check, 5000)
      })
    }
    check()
    window.addEventListener('focus', check)
    document.addEventListener('visibilitychange', check)
    return () => {
      stopped = true
      window.clearTimeout(retry)
      window.removeEventListener('focus', check)
      document.removeEventListener('visibilitychange', check)
    }
  }, [isSameHousehold])

  return { revision, isSameHousehold }
}
