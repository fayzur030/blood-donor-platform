import { afterEach, describe, expect, it, vi } from 'vitest'

import { POST } from './route'

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('Better Auth frontend relay', () => {
  it('forwards login requests and returns the session cookie to the frontend origin', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response('{"ok":true}', {
        status: 200,
        headers: {
          'content-type': 'application/json',
          'set-cookie': 'better-auth.session_token=new-session; Path=/; HttpOnly',
        },
      })
    )
    vi.stubGlobal('fetch', fetchMock)

    const request = new Request('http://localhost:3000/api/auth/sign-in/email', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        cookie: 'better-auth.session_token=old-session',
        origin: 'http://localhost:3000',
      },
      body: '{"email":"donor@example.com"}',
    })
    const response = await POST(request, {
      params: Promise.resolve({ path: ['sign-in', 'email'] }),
    })

    expect(fetchMock).toHaveBeenCalledOnce()
    expect(String(fetchMock.mock.calls[0][0])).toMatch(/\/auth\/sign-in\/email$/)
    expect(fetchMock.mock.calls[0][1].headers.get('cookie')).toContain('old-session')
    expect(response.status).toBe(200)
    expect(response.headers.get('set-cookie')).toContain('new-session')
  })
})
