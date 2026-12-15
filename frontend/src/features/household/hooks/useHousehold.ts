import { useEffect, useRef, useState } from 'react'
import {
  createHousehold,
  getHousehold,
  leaveHousehold,
  removeHouseholdMember,
  renameHousehold,
} from '#/features/household/functions'
import { HOUSEHOLD_ERROR } from '#/features/household/household'
import type { Household } from '#/features/household/household'

export function useHousehold({ userId }: { userId: string }) {
  const [household, setHousehold] = useState<Household | null>(null)
  const [loadFailed, setLoadFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [saveError, setSaveError] = useState<'exists' | 'failed' | null>(null)
  // Only the newest load applies, and a save makes the pending ones old.
  const latestLoad = useRef(0)

  useEffect(() => {
    const load = ++latestLoad.current

    void getHousehold()
      .then((loaded) => {
        if (load !== latestLoad.current) return
        setHousehold(loaded)
        setLoadFailed(false)
      })
      .catch(() => {
        if (load === latestLoad.current) setLoadFailed(true)
      })
  }, [userId, attempt])

  const reload = () => setAttempt((current) => current + 1)
  const clearSaveError = () => setSaveError(null)

  /** Resolves false when it was not saved. The reload picks up a change made
   *  elsewhere, such as a household already created in another tab. */
  async function save(request: () => Promise<Household>) {
    clearSaveError()
    try {
      const saved = await request()
      latestLoad.current += 1
      setHousehold(saved)
      return true
    } catch (error) {
      const exists =
        error instanceof Error && error.message === HOUSEHOLD_ERROR.exists
      setSaveError(exists ? 'exists' : 'failed')
      reload()
      return false
    }
  }

  /** Leaving or removing. Resolves null once done, or the error's code; the
   *  reload then shows what is true now. */
  async function changeMembers(request: () => Promise<Household>) {
    clearSaveError()
    try {
      const changed = await request()
      latestLoad.current += 1
      setHousehold(changed)
      return null
    } catch (error) {
      reload()
      return error instanceof Error ? error.message : ''
    }
  }

  return {
    household,
    loadFailed,
    saveError,
    clearSaveError,
    reload,
    create: (name: string) => save(() => createHousehold({ data: { name } })),
    rename: (name: string) => save(() => renameHousehold({ data: { name } })),
    leave: () => changeMembers(() => leaveHousehold()),
    removeMember: (memberId: string) =>
      changeMembers(() =>
        removeHouseholdMember({ data: { userId: memberId } }),
      ),
  }
}
