import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { apiFetch } from './api'

const { mockFetch, mockToken } = vi.hoisted(() => ({
  mockFetch: vi.fn(),
  mockToken: vi.fn(),
}))

vi.mock('@/lib/auth-client', () => ({
  authClient: { token: mockToken },
}))

describe('apiFetch', () => {
  beforeEach(() => {
    mockFetch.mockReset()
    mockToken.mockReset()
    vi.stubGlobal('fetch', mockFetch)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('adds the Better Auth token to the Authorization header', async () => {
    mockToken.mockResolvedValue({ data: { token: 'jwt-token' } })
    const response = new Response(null, { status: 204 })
    mockFetch.mockResolvedValue(response)

    await expect(apiFetch('/api/example')).resolves.toBe(response)

    expect(mockFetch).toHaveBeenCalledTimes(1)
    const [url, options] = mockFetch.mock.calls[0]
    expect(url).toBe('/api/example')
    expect(new Headers(options.headers).get('Authorization')).toBe(
      'Bearer jwt-token'
    )
  })

  it('continues without an Authorization header when no token is available', async () => {
    mockToken.mockResolvedValue({ data: null })
    mockFetch.mockResolvedValue(new Response(null, { status: 200 }))

    await apiFetch('/api/example')

    const [, options] = mockFetch.mock.calls[0]
    expect(new Headers(options.headers).has('Authorization')).toBe(false)
  })

  it('continues without an Authorization header when token lookup fails', async () => {
    mockToken.mockRejectedValue(new Error('Token endpoint unavailable'))
    mockFetch.mockResolvedValue(new Response(null, { status: 200 }))

    await apiFetch('/api/example')

    const [, options] = mockFetch.mock.calls[0]
    expect(new Headers(options.headers).has('Authorization')).toBe(false)
  })

  it('always includes credentials even when the caller overrides them', async () => {
    mockToken.mockResolvedValue({ data: { token: 'jwt-token' } })
    mockFetch.mockResolvedValue(new Response(null, { status: 200 }))

    await apiFetch('/api/example', { credentials: 'omit' })

    const [, options] = mockFetch.mock.calls[0]
    expect(options.credentials).toBe('include')
  })

  it('preserves existing request options and headers', async () => {
    mockToken.mockResolvedValue({ data: { token: 'jwt-token' } })
    mockFetch.mockResolvedValue(new Response(null, { status: 201 }))
    const controller = new AbortController()

    await apiFetch('/api/example', {
      method: 'POST',
      body: JSON.stringify({ name: 'Rokto' }),
      cache: 'no-store',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        'X-Custom-Header': 'existing',
      },
    })

    const [url, options] = mockFetch.mock.calls[0]
    expect(url).toBe('/api/example')
    expect(options).toMatchObject({
      method: 'POST',
      body: JSON.stringify({ name: 'Rokto' }),
      cache: 'no-store',
      signal: controller.signal,
    })

    const headers = new Headers(options.headers)
    expect(headers.get('Content-Type')).toBe('application/json')
    expect(headers.get('X-Custom-Header')).toBe('existing')
    expect(headers.get('Authorization')).toBe('Bearer jwt-token')
  })
})
