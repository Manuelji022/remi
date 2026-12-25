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

  /** Leaving or removing. Resolves null once done, or the error's code.
   *  `isDone` tells from a fresh read that it had already happened elsewhere. */
  async function changeMembers(
    request: () => Promise<Household>,
    isDone: (code: string, current: Household) => boolean,
  ) {
    clearSaveError()
    let next: Household
    let failure: string | null = null
    try {
      next = await request()
    } catch (error) {
      failure = error instanceof Error ? error.message : ''
      try {
        next = await getHousehold()
      } catch {
        reload()
        return failure
      }
      if (isDone(failure, next)) failure = null
    }
    latestLoad.current += 1
    setHousehold(next)
    return failure
  }

  return {
    household,
    loadFailed,
    saveError,
    clearSaveError,
    reload,
    create: (name: string) => save(() => createHousehold({ data: { name } })),
    rename: (householdId: string, name: string) =>
      save(() => renameHousehold({ data: { householdId, name } })),
    leave: (householdId: string) =>
      changeMembers(
        () => leaveHousehold({ data: { householdId } }),
        // Already out of it: removed, or moved to another from elsewhere.
        (_code, current) => current.id !== householdId,
      ),
    removeMember: (memberId: string) =>
      changeMembers(
        () => removeHouseholdMember({ data: { userId: memberId } }),
        (code) => code === HOUSEHOLD_ERROR.memberNotFound,
      ),
  }
}
