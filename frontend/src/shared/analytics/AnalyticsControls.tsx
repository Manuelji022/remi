import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { useLocation } from '@tanstack/react-router'
import { Button } from '#/components/primitives'
import { authClient } from '#/features/auth/auth-client'
import { useI18n } from '#/shared/i18n'
import { stopBrowserAnalytics, syncBrowserAnalytics } from './browser'
import {
  ANALYTICS_CONSENT_COOKIE,
  ANALYTICS_CONSENT_MAX_AGE,
  readAnalyticsChoice,
} from './events'
import type { AnalyticsChoice } from './events'
import './analytics.css'

const changeEvent = 'remi-analytics-consent'
const getChoice = () => readAnalyticsChoice(document.cookie)
function consentChannel() {
  try {
    return new BroadcastChannel(changeEvent)
  } catch {
    return undefined
  }
}
function subscribe(notify: () => void) {
  const channel = consentChannel()
  channel?.addEventListener('message', notify)
  for (const event of [changeEvent, 'focus', 'pageshow'])
    window.addEventListener(event, notify)
  return () => {
    channel?.close()
    for (const event of [changeEvent, 'focus', 'pageshow'])
      window.removeEventListener(event, notify)
  }
}

export function AnalyticsControls({
  token,
  policyUrl,
}: {
  token: string
  policyUrl: string
}) {
  const { t } = useI18n()
  const choice = useSyncExternalStore(subscribe, getChoice, () => undefined)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  const { data: session, isPending, error } = authClient.useSession()
  const userId = session?.user.id ?? null
  const pathname = useLocation({ select: (location) => location.pathname })

  useEffect(() => {
    if (choice !== 'allow') {
      if (choice !== undefined) stopBrowserAnalytics()
      return
    }
    if (isPending || error) return
    let current = true
    void syncBrowserAnalytics(token, userId, () => current)
    return () => {
      current = false
    }
  }, [choice, error, isPending, pathname, token, userId])

  function choose(value: AnalyticsChoice) {
    const secure = window.location.protocol === 'https:' ? '; Secure' : ''
    document.cookie = `${ANALYTICS_CONSENT_COOKIE}=${value}; Path=/; Max-Age=${ANALYTICS_CONSENT_MAX_AGE}; SameSite=Lax${secure}`
    if (value === 'decline') stopBrowserAnalytics()
    window.dispatchEvent(new Event(changeEvent))
    const channel = consentChannel()
    channel?.postMessage(null)
    channel?.close()
    if (settingsOpen) trigger.current?.focus({ preventScroll: true })
    setSettingsOpen(false)
  }

  const isOpen = choice === null || settingsOpen
  return (
    <>
      <Button
        id="analytics-settings"
        ref={trigger}
        variant="ghost"
        aria-expanded={isOpen}
        onClick={() => setSettingsOpen(!settingsOpen)}
      >
        {t('analytics.settings')}
      </Button>
      {isOpen && (
        <section
          id="analytics-notice"
          className="analytics-notice"
          aria-labelledby="analytics-title"
        >
          <h2 id="analytics-title">{t('analytics.title')}</h2>
          <p>
            {t('analytics.description')}{' '}
            <a className="text-link" href={policyUrl}>
              {t('analytics.privacy')}
            </a>
          </p>
          <div className="analytics-actions">
            <Button variant="secondary" onClick={() => choose('decline')}>
              {t('analytics.decline')}
            </Button>
            <Button variant="secondary" onClick={() => choose('allow')}>
              {t('analytics.allow')}
            </Button>
          </div>
        </section>
      )}
    </>
  )
}
