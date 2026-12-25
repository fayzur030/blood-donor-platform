import { NextResponse, type NextRequest } from 'next/server'
import createMiddleware from 'next-intl/middleware'

import { API_BASE_URL } from '@/config/env'
import {
  collapseLeadingLocalePrefixes,
  splitLocaleFromPathname,
} from '@/i18n/redirects'
import { routing } from '@/i18n/routing'

const handleI18nRouting = createMiddleware(routing)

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

function redirectWithI18nCookies(
  url: URL,
  i18nResponse: NextResponse
): NextResponse {
  const response = NextResponse.redirect(url)

  for (const cookie of i18nResponse.headers.getSetCookie()) {
    response.headers.append('set-cookie', cookie)
  }

  return response
}

export async function proxy(request: NextRequest) {
  const i18nResponse = handleI18nRouting(request)
  const { locale } = splitLocaleFromPathname(request.nextUrl.pathname)

  // next-intl handles the locale redirect or rewrite for unprefixed paths.
  if (!locale) {
    return i18nResponse
  }

  const pathname = collapseLeadingLocalePrefixes(request.nextUrl.pathname)

  if (pathname !== splitLocaleFromPathname(request.nextUrl.pathname).pathname) {
    const canonicalPath = pathname === '/' ? `/${locale}` : `/${locale}${pathname}`
    return redirectWithI18nCookies(
      new URL(`${canonicalPath}${request.nextUrl.search}`, request.url),
      i18nResponse
    )
  }

  const isAuthPage = pathname === '/login' || pathname === '/register'

  if (isAuthPage && hasSessionCookie(request)) {
    if (await hasValidSession(request)) {
      return redirectWithI18nCookies(
        new URL(`/${locale}/dashboard`, request.url),
        i18nResponse
      )
    }

    return i18nResponse
  }

  const isDashboardPage =
    pathname === '/dashboard' || pathname.startsWith('/dashboard/')

  if (isDashboardPage && !hasSessionCookie(request)) {
    const loginUrl = new URL(`/${locale}/login`, request.url)
    loginUrl.searchParams.set(
      'redirectTo',
      `${pathname}${request.nextUrl.search}`
    )

    return redirectWithI18nCookies(loginUrl, i18nResponse)
  }

  return i18nResponse
}

export const config = {
  matcher: ['/((?!api|_next|_vercel|.*\\..*).*)'],
}
