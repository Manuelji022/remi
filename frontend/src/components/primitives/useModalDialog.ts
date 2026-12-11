import {
  createContext,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
} from 'react'
import { flushSync } from 'react-dom'
import type { SyntheticEvent } from 'react'

/** Shared by Dialog and Sheet: opens the native `<dialog>` as a modal on
 *  mount (focus trap, inert page, Escape), closes it on unmount and gives
 *  focus back to `returnFocusTo`, or else to what had it before. Escape asks
 *  `onDismiss` instead of closing, so the owner decides (it may be busy or
 *  hold unsaved input).
 *
 *  `requestDismiss` is the user's way out (Escape, scrim, a close button): it
 *  plays the exit animation, then asks `onDismiss`. A close the owner starts
 *  itself (it unmounts the surface) stays instant. */

/** The exit lasts `--duration-base` (200ms), or `--duration-fade` (also 200ms)
 *  under reduced motion. Only a fallback in case `animationend` never fires,
 *  so keep it in step with those two tokens. */
const EXIT_MS = 200
const EXIT_FALLBACK_MS = EXIT_MS + 50

/** Lets a button inside the surface (its own Cancel or Close) take the same
 *  way out as Escape. Read it through `DismissButton`. */
export const DismissContext = createContext<(() => void) | null>(null)

export function useModalDialog({
  onDismiss,
  dismissDisabled = false,
  returnFocusTo,
}: {
  onDismiss: () => void
  dismissDisabled?: boolean
  returnFocusTo?: HTMLElement | null
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const opener = useRef<HTMLElement | null>(null)
  const latest = useRef({ onDismiss, dismissDisabled })
  const closing = useRef(false)
  const cancelExit = useRef<(() => void) | null>(null)

  useLayoutEffect(() => {
    latest.current = { onDismiss, dismissDisabled }
  })

  // Layout effects run before showModal() moves focus inside. The dialog is
  // already detached when the cleanup runs, so the browser can't restore it.
  useLayoutEffect(() => {
    const active = document.activeElement
    opener.current = active instanceof HTMLElement ? active : null
  }, [])

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    dialog.showModal()
    return () => {
      cancelExit.current?.()
      if (dialog.open) dialog.close()
      const target = returnFocusTo ?? opener.current
      if (target?.isConnected && !target.matches(':disabled')) target.focus()
    }
  }, [returnFocusTo])

  const requestDismiss = useCallback(() => {
    const dialog = ref.current
    if (!dialog || latest.current.dismissDisabled) return
    if (closing.current) return
    closing.current = true
    dialog.setAttribute('data-closing', '')

    // A drag in progress hands over to the exit, which starts from rest.
    dialog.removeAttribute('data-dragging')
    dialog.style.translate = ''

    let timer = 0
    const rollback = () => {
      // The entrance replays on purpose: a refused surface returns with the motion the user knows.
      dialog.removeAttribute('data-closing')
      closing.current = false
    }
    const finish = () => {
      dialog.removeEventListener('animationend', onEnd)
      window.clearTimeout(timer)
      cancelExit.current = null
      // Something (a save) may have started while the exit played.
      if (latest.current.dismissDisabled) return rollback()
      // Runs from an animationend or timer callback, never during render or
      // an effect, so flushSync is allowed: the owner's update commits before
      // the check below, and an accepted close never sees the entry replay.
      flushSync(() => latest.current.onDismiss())
      // Still mounted: the owner refused, so go back to rest.
      if (dialog.isConnected) rollback()
    }
    const onEnd = (event: AnimationEvent) => {
      if (
        event.target === dialog &&
        !event.pseudoElement &&
        event.animationName.endsWith('-out')
      ) {
        finish()
      }
    }

    // A surface with no exit of its own (the `bare` Dialog) closes at once.
    const named = getComputedStyle(dialog).animationName
    if (!named.split(',').some((name) => name.trim().endsWith('-out'))) {
      finish()
      return
    }
    dialog.addEventListener('animationend', onEnd)
    timer = window.setTimeout(finish, EXIT_FALLBACK_MS)
    cancelExit.current = () => {
      dialog.removeEventListener('animationend', onEnd)
      window.clearTimeout(timer)
    }
  }, [])

  const onCancel = (event: SyntheticEvent<HTMLDialogElement>) => {
    event.preventDefault()
    requestDismiss()
  }

  return { ref, onCancel, requestDismiss, closing }
}
