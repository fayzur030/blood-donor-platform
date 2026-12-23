import { API_BASE_URL } from '@/config/env'

type RouteContext = {
  params: Promise<{ path: string[] }>
}

async function forwardAuthRequest(request: Request, context: RouteContext) {
  const { path } = await context.params
  const upstreamUrl = new URL(
    `${path.map((segment) => encodeURIComponent(segment)).join('/')}${new URL(request.url).search}`,
    `${API_BASE_URL}/auth/`
  )
  const headers = new Headers()

  for (const name of ['accept', 'authorization', 'content-type', 'cookie', 'origin', 'user-agent']) {
    const value = request.headers.get(name)
    if (value) headers.set(name, value)
  }

  try {
    const response = await fetch(upstreamUrl, {
      method: request.method,
      headers,
      body: request.method === 'GET' || request.method === 'HEAD'
        ? undefined
        : await request.arrayBuffer(),
      cache: 'no-store',
      redirect: 'manual',
    })
    const responseHeaders = new Headers()

    for (const name of ['cache-control', 'content-type', 'location']) {
      const value = response.headers.get(name)
      if (value) responseHeaders.set(name, value)
    }

    for (const cookie of response.headers.getSetCookie()) {
      responseHeaders.append('set-cookie', cookie)
    }

    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers: responseHeaders,
    })
  } catch {
    return Response.json(
      { message: 'The authentication service is temporarily unavailable.' },
      { status: 502 }
    )
  }
}

export const GET = forwardAuthRequest
export const POST = forwardAuthRequest
export const PUT = forwardAuthRequest
export const PATCH = forwardAuthRequest
export const DELETE = forwardAuthRequest
export const OPTIONS = forwardAuthRequest
