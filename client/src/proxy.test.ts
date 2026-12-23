import { afterEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'

import { proxy } from './proxy'

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('frontend route protection', () => {
  it('redirects unauthenticated dashboard requests and preserves their path and query', async () => {
    const response = await proxy(
      new NextRequest('http://localhost:3000/dashboard/funding-history?page=2')
    )
    const location = new URL(response.headers.get('location') ?? '')

    expect(location.pathname).toBe('/login')
    expect(location.searchParams.get('redirectTo')).toBe(
      '/dashboard/funding-history?page=2'
    )
  })

  it('allows requests with a Better Auth session cookie through without another API request', async () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)

    const response = await proxy(
      new NextRequest('http://localhost:3000/dashboard/profile', {
        headers: { cookie: 'better-auth.session_token=session-value' },
      })
    )

    expect(response.headers.get('x-middleware-next')).toBe('1')
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('keeps public pages accessible without a session cookie', async () => {
    const response = await proxy(new NextRequest('http://localhost:3000/donation-requests/123'))

    expect(response.headers.get('x-middleware-next')).toBe('1')
  })

  it('redirects an authenticated user away from login after verifying the session', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        Response.json({ user: { id: 'verified-user' }, session: { id: 'session' } })
      )
    )

    const response = await proxy(
      new NextRequest('http://localhost:3000/login', {
        headers: { cookie: 'better-auth.session_token=session-value' },
      })
    )

    expect(new URL(response.headers.get('location') ?? '').pathname).toBe('/dashboard')
  })

  it('allows login when the session cookie is expired or invalid', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json(null)))

    const response = await proxy(
      new NextRequest('http://localhost:3000/login', {
        headers: { cookie: 'better-auth.session_token=expired-value' },
      })
    )

    expect(response.headers.get('x-middleware-next')).toBe('1')
  })
})
