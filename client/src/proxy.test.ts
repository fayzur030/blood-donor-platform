import { afterEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'

import { config, proxy } from './proxy'

afterEach(() => {
  vi.unstubAllGlobals()
})

function createRequest(
  path: string,
  init?: ConstructorParameters<typeof NextRequest>[1]
) {
  return new NextRequest(`http://localhost:3000${path}`, init)
}

function getLocation(response: Response) {
  return new URL(
    response.headers.get('location') ?? '',
    'http://localhost:3000'
  )
}

describe('locale routing', () => {
  it('redirects unprefixed routes to the default locale and preserves query parameters', async () => {
    const response = await proxy(
      createRequest('/donation-requests/123?tab=details&page=2')
    )
    const location = getLocation(response)

    expect(response.status).toBe(307)
    expect(location.pathname).toBe('/en/donation-requests/123')
    expect(location.search).toBe('?tab=details&page=2')
  })

  it.each(['/en', '/bn', '/en/donation-requests?page=1', '/bn/search?q=blood'])(
    'serves explicit locale route %s',
    async (path) => {
      const response = await proxy(createRequest(path))

      expect(response.headers.get('x-middleware-next')).toBe('1')
    }
  )

  it('removes duplicate locale prefixes without dropping the query string', async () => {
    const response = await proxy(
      createRequest('/en/bn/dashboard/profile?tab=security')
    )
    const location = getLocation(response)

    expect(location.pathname).toBe('/en/dashboard/profile')
    expect(location.search).toBe('?tab=security')
  })
})

describe('frontend route protection', () => {
  it.each(['en', 'bn'] as const)(
    'redirects unauthenticated %s dashboard requests and preserves their path and query',
    async (locale) => {
      const fetchMock = vi.fn()
      vi.stubGlobal('fetch', fetchMock)

      const response = await proxy(
        createRequest(`/${locale}/dashboard/funding-history?page=2`)
      )
      const location = getLocation(response)

      expect(location.pathname).toBe(`/${locale}/login`)
      expect(location.searchParams.get('redirectTo')).toBe(
        '/dashboard/funding-history?page=2'
      )
      expect(fetchMock).not.toHaveBeenCalled()

      if (locale === 'bn') {
        expect(response.headers.get('set-cookie')).toContain('NEXT_LOCALE=bn')
      }
    }
  )

  it('redirects unprefixed dashboard requests to the locale before login, preserving query parameters', async () => {
    const firstResponse = await proxy(
      createRequest('/dashboard/funding-history?page=2')
    )
    const localizedLocation = getLocation(firstResponse)

    expect(localizedLocation.pathname).toBe('/en/dashboard/funding-history')
    expect(localizedLocation.search).toBe('?page=2')

    const secondResponse = await proxy(
      createRequest(`${localizedLocation.pathname}${localizedLocation.search}`)
    )
    const loginLocation = getLocation(secondResponse)

    expect(loginLocation.pathname).toBe('/en/login')
    expect(loginLocation.searchParams.get('redirectTo')).toBe(
      '/dashboard/funding-history?page=2'
    )
  })

  it.each(['en', 'bn'] as const)(
    'allows authenticated %s dashboard requests without another API request',
    async (locale) => {
      const fetchMock = vi.fn()
      vi.stubGlobal('fetch', fetchMock)

      const response = await proxy(
        createRequest(`/${locale}/dashboard/profile`, {
          headers: { cookie: 'better-auth.session_token=session-value' },
        })
      )

      expect(response.headers.get('x-middleware-next')).toBe('1')
      expect(fetchMock).not.toHaveBeenCalled()
    }
  )

  it.each(['en', 'bn'] as const)(
    'keeps public %s pages accessible without a session cookie',
    async (locale) => {
      const response = await proxy(
        createRequest(`/${locale}/donation-requests/123`)
      )

      expect(response.headers.get('x-middleware-next')).toBe('1')
    }
  )

  it.each([
    ['en', 'login'],
    ['bn', 'login'],
    ['en', 'register'],
    ['bn', 'register'],
  ] as const)(
    'redirects an authenticated user away from %s/%s after verifying the session',
    async (locale, page) => {
      const fetchMock = vi
        .fn()
        .mockResolvedValue(
          Response.json({
            user: { id: 'verified-user' },
            session: { id: 'session' },
          })
        )
      vi.stubGlobal('fetch', fetchMock)

      const response = await proxy(
        createRequest(`/${locale}/${page}`, {
          headers: { cookie: 'better-auth.session_token=session-value' },
        })
      )
      const location = getLocation(response)

      expect(location.pathname).toBe(`/${locale}/dashboard`)
      expect(fetchMock).toHaveBeenCalledOnce()

      if (locale === 'bn') {
        expect(response.headers.get('set-cookie')).toContain('NEXT_LOCALE=bn')
      }
    }
  )

  it.each([
    ['en', 'login'],
    ['bn', 'register'],
  ] as const)(
    'allows %s/%s when the session cookie is expired or invalid',
    async (locale, page) => {
      vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json(null)))

      const response = await proxy(
        createRequest(`/${locale}/${page}`, {
          headers: { cookie: 'better-auth.session_token=expired-value' },
        })
      )

      expect(response.headers.get('x-middleware-next')).toBe('1')
    }
  )
})

describe('proxy matcher', () => {
  const matcher = new RegExp(`^${config.matcher[0]}$`)

  it('leaves the Better Auth relay and static assets unprefixed', () => {
    expect(matcher.test('/api/auth/sign-in/email')).toBe(false)
    expect(matcher.test('/_next/static/chunk.js')).toBe(false)
    expect(matcher.test('/favicon.ico')).toBe(false)
  })

  it('matches localized application routes', () => {
    expect(matcher.test('/en/login')).toBe(true)
    expect(matcher.test('/bn/dashboard')).toBe(true)
  })
})
