import { describe, expect, it, vi } from 'vitest'

import { parseApiResponse } from './api-response'

function createApiError(
  message: string,
  statusCode: number,
  fieldErrors?: Record<string, string>
) {
  return Object.assign(new Error(message), { statusCode, fieldErrors })
}

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

describe('parseApiResponse', () => {
  it('returns data from a successful response', async () => {
    const createError = vi.fn(createApiError)

    const data = await parseApiResponse<{ id: string }>(
      jsonResponse({ success: true, data: { id: 'item-1' } }),
      'Request failed.',
      createError
    )

    expect(data).toEqual({ id: 'item-1' })
    expect(createError).not.toHaveBeenCalled()
  })

  it('throws a mapped API error with response details', async () => {
    const createError = vi.fn(createApiError)

    await expect(
      parseApiResponse(
        jsonResponse(
          {
            success: false,
            message: 'Please check the form.',
            errors: { email: 'Email is required.' },
          },
          422
        ),
        'Request failed.',
        createError
      )
    ).rejects.toMatchObject({
      message: 'Please check the form.',
      statusCode: 422,
      fieldErrors: { email: 'Email is required.' },
    })
    expect(createError).toHaveBeenCalledWith(
      'Please check the form.',
      422,
      { email: 'Email is required.' }
    )
  })

  it('uses the fallback message when the API error has no message', async () => {
    const createError = vi.fn(createApiError)

    await expect(
      parseApiResponse(
        jsonResponse({ success: false }, 400),
        'Request failed.',
        createError
      )
    ).rejects.toMatchObject({
      message: 'Request failed.',
      statusCode: 400,
    })
    expect(createError).toHaveBeenCalledWith('Request failed.', 400, undefined)
  })

  it('rejects a response with an invalid or missing data envelope', async () => {
    const createError = vi.fn(createApiError)

    await expect(
      parseApiResponse(
        jsonResponse({ data: { id: 'item-1' } }),
        'Request failed.',
        createError
      )
    ).rejects.toMatchObject({
      message: 'Request failed.',
      statusCode: 200,
    })
    expect(createError).toHaveBeenCalledWith('Request failed.', 200, undefined)
  })

  it('returns undefined for a successful response without data', async () => {
    const createError = vi.fn(createApiError)

    const data = await parseApiResponse<{ id: string } | undefined>(
      jsonResponse({ success: true }),
      'Request failed.',
      createError
    )

    expect(data).toBeUndefined()
    expect(createError).not.toHaveBeenCalled()
  })

  it('rejects a successful response without data when data is required', async () => {
    const createError = vi.fn(createApiError)

    await expect(
      parseApiResponse(
        jsonResponse(
          { success: true, message: 'Response data is missing.' },
          200
        ),
        'Request failed.',
        createError,
        true
      )
    ).rejects.toMatchObject({
      message: 'Response data is missing.',
      statusCode: 200,
    })
    expect(createError).toHaveBeenCalledWith(
      'Response data is missing.',
      200,
      undefined
    )
  })

  it('uses the fallback message for malformed JSON', async () => {
    const createError = vi.fn(createApiError)

    await expect(
      parseApiResponse(
        new Response('not-json', { status: 502 }),
        'Request failed.',
        createError
      )
    ).rejects.toMatchObject({
      message: 'Request failed.',
      statusCode: 502,
    })
    expect(createError).toHaveBeenCalledWith('Request failed.', 502, undefined)
  })
})
