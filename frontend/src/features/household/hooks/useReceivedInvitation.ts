import { useEffect, useState } from 'react'
import {
  getHousehold,
  getReceivedInvitation,
} from '#/features/household/functions'
import type {
  Household,
  ReceivedInvitation,
} from '#/features/household/household'

type Result =
  { invitation: ReceivedInvitation; household: Household } | { error: string }

/** One received invitation and the household its reader is in now, or the code
 *  of why they could not be read. Null while loading. */
export function useReceivedInvitation(id: string) {
  const [result, setResult] = useState<Result | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let cancelled = false

    void Promise.all([getReceivedInvitation({ data: { id } }), getHousehold()])
      .then(([invitation, household]) => {
        if (!cancelled) setResult({ invitation, household })
      })
      .catch((error: unknown) => {
        if (cancelled) return
        setResult({ error: error instanceof Error ? error.message : '' })
      })

    return () => {
      cancelled = true
    }
  }, [id, attempt])

  return { result, reload: () => setAttempt((current) => current + 1) }
}
