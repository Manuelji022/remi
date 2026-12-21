import { useSyncExternalStore } from 'react'

export type InstallPlatform = 'iphone' | 'android' | 'computer'

/** Chrome and Edge's `beforeinstallprompt` event; not in the DOM typings. */
interface InstallPromptEvent extends Event {
  prompt: () => Promise<unknown>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

/*
 * What the browser lets us do about installing Remi. The browser fires
 * `beforeinstallprompt` once, early, possibly before the landing page has
 * mounted, so the listener goes up as soon as this module loads in the
 * browser and keeps the event until someone taps "Install Remi".
 */
let deferredPrompt: InstallPromptEvent | null = null
let installed = false
const listeners = new Set<() => void>()
const notify = () => listeners.forEach((listener) => listener())

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (event) => {
    // Keep the event for our own button instead of the browser's mini-bar.
    event.preventDefault()
    deferredPrompt = event as InstallPromptEvent
    notify()
  })
  window.addEventListener('appinstalled', () => {
    deferredPrompt = null
    installed = true
    notify()
  })
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** True once the browser offers its own install prompt. */
export function useCanPromptInstall() {
  return useSyncExternalStore(
    subscribe,
    () => deferredPrompt !== null,
    () => false,
  )
}

/** Opens the browser's install prompt; the event can only be used once. */
export async function promptInstall() {
  const event = deferredPrompt
  if (!event) return
  deferredPrompt = null
  notify()
  await event.prompt()
  const { outcome } = await event.userChoice
  if (outcome === 'accepted') {
    installed = true
    notify()
  }
}

function isStandalone() {
  return (
    installed ||
    window.matchMedia('(display-mode: standalone)').matches ||
    // iOS Safari's own flag for a home-screen web app.
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  )
}

/** True when Remi is running as the installed app, or was just installed. */
export function useIsInstalled() {
  return useSyncExternalStore(subscribe, isStandalone, () => false)
}

function detectPlatform(): InstallPlatform {
  const { userAgent, maxTouchPoints } = navigator
  // iPadOS reports a Mac; only the touch screen gives it away.
  if (
    /iPhone|iPad|iPod/.test(userAgent) ||
    (/Macintosh/.test(userAgent) && maxTouchPoints > 1)
  ) {
    return 'iphone'
  }
  if (/Android/.test(userAgent)) return 'android'
  return 'computer'
}

const noSubscription = () => () => {}

/** The visitor's platform; null while drawn on the server. */
export function useDetectedPlatform() {
  return useSyncExternalStore<InstallPlatform | null>(
    noSubscription,
    detectPlatform,
    () => null,
  )
}
