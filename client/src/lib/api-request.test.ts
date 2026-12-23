import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { requestJson } from './api-request'

const { mockApiFetch } = vi.hoisted(() => ({
  mockApiFetch: vi.fn(),
}))

vi.mock('@/lib/api', () => ({
  apiFetch: mockApiFetch,
}))

const mockFetch = vi.fn()

class TestApiError extends Error {
  constructor(
    message: string,
    readonly statusCode: number,
    readonly fieldErrors?: Record<string, string>
  ) {
    super(message)
    this.name = 'TestApiError'
  }
}

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

describe('requestJson', () => {
  beforeEach(() => {
    mockApiFetch.mockReset()
    mockFetch.mockReset()
    vi.stubGlobal('fetch', mockFetch)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('uses apiFetch and returns parsed data for protected requests', async () => {
    const options: RequestInit = {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Rokto' }),
    }
    mockApiFetch.mockResolvedValue(
      jsonResponse({ success: true, data: { id: 'item-1' } })
    )

    const data = await requestJson<{ id: string }>(
      '/api/protected',
      options,
      'Request failed.',
      TestApiError
    )

    expect(data).toEqual({ id: 'item-1' })
    expect(mockApiFetch).toHaveBeenCalledWith('/api/protected', options)
    expect(mockFetch).not.toHaveBeenCalled()
  })

  it('uses plain fetch for public requests', async () => {
    const options: RequestInit = { method: 'GET' }
    mockFetch.mockResolvedValue(
      jsonResponse({ success: true, data: { id: 'public-1' } })
    )

    const data = await requestJson<{ id: string }>(
      '/api/public',
      options,
      'Request failed.',
      TestApiError,
      false
    )

    expect(data).toEqual({ id: 'public-1' })
    expect(mockFetch).toHaveBeenCalledWith('/api/public', options)
    expect(mockApiFetch).not.toHaveBeenCalled()
  })

  it('throws the supplied error class with response details', async () => {
    mockApiFetch.mockResolvedValue(
      jsonResponse(
        {
          success: false,
          message: 'Please check the form.',
          errors: { email: 'Email is required.' },
        },
        422
      )
    )

    await expect(
      requestJson(
        '/api/protected',
        { method: 'GET' },
        'Request failed.',
        TestApiError
      )
    ).rejects.toMatchObject({
      name: 'TestApiError',
      message: 'Please check the form.',
      statusCode: 422,
      fieldErrors: { email: 'Email is required.' },
    })
  })

  it('throws the supplied error class when data is required but missing', async () => {
    mockApiFetch.mockResolvedValue(jsonResponse({ success: true }))

    await expect(
      requestJson(
        '/api/protected',
        { method: 'GET' },
        'Response data is missing.',
        TestApiError,
        true,
        true
      )
    ).rejects.toMatchObject({
      name: 'TestApiError',
      message: 'Response data is missing.',
      statusCode: 200,
    })
  })

  it('propagates AbortError unchanged', async () => {
    const abortError = new DOMException('The operation was aborted.', 'AbortError')
    mockFetch.mockRejectedValue(abortError)

    await expect(
      requestJson(
        '/api/public',
        { method: 'GET' },
        'Request failed.',
        TestApiError,
        false
      )
    ).rejects.toBe(abortError)
  })

  it('propagates network errors unchanged', async () => {
    const networkError = new TypeError('Failed to fetch')
    mockApiFetch.mockRejectedValue(networkError)

    await expect(
      requestJson(
        '/api/protected',
        { method: 'GET' },
        'Request failed.',
        TestApiError
      )
    ).rejects.toBe(networkError)
  })
})
