import { NextResponse, type NextRequest } from 'next/server'

import { API_BASE_URL } from '@/config/env'

const SESSION_COOKIE_NAMES = [
  'better-auth.session_token',
  '__Secure-better-auth.session_token',
  'better-auth-session_token',
  '__Secure-better-auth-session_token',
]

function hasSessionCookie(request: NextRequest) {
  return SESSION_COOKIE_NAMES.some((name) => request.cookies.has(name))
}

async function hasValidSession(request: NextRequest) {
  const cookie = request.headers.get('cookie')
  if (!cookie) return false

  try {
    // Validate only when someone opens an auth page. Protected page navigation
    // does not trigger an extra session/API request.
    const response = await fetch(`${API_BASE_URL}/auth/get-session`, {
      headers: {
        cookie,
        origin: request.nextUrl.origin,
      },
      cache: 'no-store',
    })

    if (!response.ok) return false
    const session = await response.json()
    return Boolean(session?.user)
  } catch {
    return false
  }
}

export async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname
  const isAuthPage = pathname === '/login' || pathname === '/register'

  if (isAuthPage && hasSessionCookie(request)) {
    if (await hasValidSession(request)) {
      return NextResponse.redirect(new URL('/dashboard', request.url))
    }

    return NextResponse.next()
  }

  if (pathname.startsWith('/dashboard') && !hasSessionCookie(request)) {
    const loginUrl = new URL('/login', request.url)
    loginUrl.searchParams.set(
      'redirectTo',
      `${pathname}${request.nextUrl.search}`
    )
    return NextResponse.redirect(loginUrl)
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/dashboard/:path*', '/login', '/register'],
}
