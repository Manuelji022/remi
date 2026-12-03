// Read-only request observer: installed before hydration so captured fetch
// references still pass through it. Every request reaches the real server.
(() => {
  window.deterministicRequests = []
  window.deterministicObservationErrors = []
  const nativeFetch = window.fetch
  const decode = value => {
    if (!value || typeof value !== 'object') return value
    if (value.t === 0) return Number(value.s)
    if (value.t === 1) return value.s
    if (value.t === 2) return null
    if (value.t === 9) return value.a.map(decode)
    if (value.t === 10) return Object.fromEntries(value.p.k.map((key, i) => [key, decode(value.p.v[i])]))
    return Object.fromEntries(Object.entries(value).map(([key, child]) => [key, decode(child)]))
  }
  const find = value => {
    if (!value || typeof value !== 'object') return
    if ('targetWeekStart' in value) return value
    for (const child of Object.values(value)) { const found = find(child); if (found) return found }
  }
  window.fetch = async (...args) => {
    const request = new Request(...args)
    if (new URL(request.url).pathname.startsWith('/_serverFn/') && request.method === 'POST') {
      try {
        const parsed = JSON.parse(await request.clone().text())
        const generation = find(decode(typeof parsed.t === 'object' ? parsed.t : parsed))
        if (generation) window.deterministicRequests.push(generation)
      } catch (error) {
        window.deterministicObservationErrors.push(String(error))
      }
    }
    return nativeFetch.apply(window, args)
  }
})()
