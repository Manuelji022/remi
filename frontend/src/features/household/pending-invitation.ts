// The invitation a signed-out visitor was opening, so that signing in can take
// them back to it. Browser only, and only a UUID is ever stored or read, so the
// value cannot point anywhere else.
import { useEffect } from 'react'
import { z } from 'zod'

const STORAGE_KEY = 'remi:pending-invitation'

export const invitationIdSchema = z.uuid()

export function invitationPath(id: string) {
  return `/household/invitation/${id}`
}

/** Null on the server and when the browser refuses storage. */
export function readPendingInvitationPath(): string | null {
  try {
    const id = invitationIdSchema.safeParse(
      window.sessionStorage.getItem(STORAGE_KEY),
    )
    return id.success ? invitationPath(id.data) : null
  } catch {
    return null
  }
}

export function clearPendingInvitation() {
  try {
    window.sessionStorage.removeItem(STORAGE_KEY)
  } catch {
    // Nothing was stored.
  }
}

export function useRememberInvitation(id: string | undefined) {
  useEffect(() => {
    const parsed = invitationIdSchema.safeParse(id)
    if (!parsed.success) return
    try {
      window.sessionStorage.setItem(STORAGE_KEY, parsed.data)
    } catch {
      // Signing in then lands in the planner, which shows the invitation.
    }
  }, [id])
}
