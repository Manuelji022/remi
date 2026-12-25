// Intercept only EU PostHog SDK traffic. The real-stack runner blocks all
// external network access even if a transport bypasses this fixture.
(() => {
  window.analyticsFixture = true
  // Exercise the non-bot path without relaxing production SDK bot filtering.
  Object.defineProperties(navigator, {
    userAgent: { value: navigator.userAgent.replace('HeadlessChrome', 'Chrome') },
    userAgentData: { value: undefined },
    webdriver: { value: false },
  })
  const eu = (url) => new URL(url, location.origin).origin === 'https://eu.i.posthog.com'
  async function record(input) {
    try {
      const bytes = typeof input === 'string' ? null : new Uint8Array(await input.arrayBuffer())
      const body = bytes?.[0] === 0x1f && bytes[1] === 0x8b
        ? await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text()
        : (bytes ? new TextDecoder().decode(bytes) : input)
      let payload
      try { payload = JSON.parse(body) } catch {
        const encoded = new URLSearchParams(body).get('data') ?? body
        payload = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(encoded), c => c.charCodeAt(0))))
      }
      const events = JSON.parse(localStorage.getItem('analytics-test-events') ?? '[]')
      events.push(...(payload.batch ?? [payload]))
      localStorage.setItem('analytics-test-events', JSON.stringify(events))
    } catch (error) {
      localStorage.setItem('analytics-test-error', String(error))
    }
  }
  function install() {
    if (window.fetch.remiAnalyticsFixture) return
    const fetch = window.fetch
    const beacon = navigator.sendBeacon.bind(navigator)
    window.fetch = async (...args) => {
      const [input] = args
      if (!eu(input instanceof Request ? input.url : input)) return fetch.apply(window, args)
      await record(new Request(...args))
      return Response.json({ status: 1 })
    }
    window.fetch.remiAnalyticsFixture = true
    navigator.sendBeacon = (url, body) => {
      if (!eu(url)) return beacon(url, body)
      if (typeof body === 'string' || body instanceof Blob) void record(body)
      return true
    }
  }
  install()
  // Native agent-browser applies its own network wrappers at document start.
  // Keep the synthetic capture outside that guard; all other traffic still goes through it.
  window.addEventListener('DOMContentLoaded', install, { once: true })
})()
