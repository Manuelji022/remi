import { useEffect, useState } from 'react'
import {
  createHousehold,
  getHousehold,
  renameHousehold,
} from '#/features/household/functions'
import type { Household } from '#/features/household/household'

export function useHousehold({ userId }: { userId: string }) {
  const [household, setHousehold] = useState<Household | null>(null)
  const [loadFailed, setLoadFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let cancelled = false

    void getHousehold()
      .then((loaded) => {
        if (cancelled) return
        setHousehold(loaded)
        setLoadFailed(false)
      })
      .catch(() => {
        if (!cancelled) setLoadFailed(true)
      })

    return () => {
      cancelled = true
    }
  }, [userId, attempt])

  const reload = () => setAttempt((current) => current + 1)

  /** Rejects when it was not saved. The reload picks up a change made
   *  elsewhere, such as a household already created in another tab. */
  async function save(request: () => Promise<Household>) {
    try {
      setHousehold(await request())
    } catch (error) {
      reload()
      throw error
    }
  }

  return {
    household,
    loadFailed,
    reload,
    create: (name: string) => save(() => createHousehold({ data: { name } })),
    rename: (name: string) => save(() => renameHousehold({ data: { name } })),
  }
}
