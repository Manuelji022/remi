// Synthetic session for the landing harness. Load with agent-browser
// --init-script; never import this file into the app. Signed out unless the
// tab's sessionStorage holds `landing:signedIn` = 'true'.
;(() => {
  const nativeFetch = window.fetch.bind(window)
  const json = (body) =>
    new Response(JSON.stringify(body), {
      headers: { 'content-type': 'application/json' },
    })

  window.fetch = async (input, init) => {
    const { pathname } = new URL(new Request(input, init).url)
    if (pathname !== '/api/auth/get-session') return nativeFetch(input, init)
    if (window.sessionStorage.getItem('landing:signedIn') !== 'true') {
      return json(null)
    }
    return json({
      session: {
        id: 'synthetic-session',
        userId: 'landing-user',
        token: 'synthetic-not-a-real-token',
        expiresAt: '2099-01-01T00:00:00.000Z',
      },
      user: {
        id: 'landing-user',
        name: 'Ana García',
        email: 'ana@example.invalid',
        emailVerified: true,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
    })
  }
})()
