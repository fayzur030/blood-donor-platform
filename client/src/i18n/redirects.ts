import {hasLocale} from 'next-intl'

import {routing, type AppLocale} from './routing'

export function normalizePathname(pathname: string): string {
  if (pathname.length <= 1) return pathname

  const normalized = pathname.replace(/\/+$/, '')
  return normalized || '/'
}

export function splitLocaleFromPathname(pathname: string): {
  locale: AppLocale | null
  pathname: string
} {
  const normalizedPathname = normalizePathname(pathname)
  const segments = normalizedPathname.split('/')
  const maybeLocale = segments[1]

  if (hasLocale(routing.locales, maybeLocale)) {
    const rest = segments.slice(2).join('/')
    return {
      locale: maybeLocale,
      pathname: rest ? `/${rest}` : '/',
    }
  }

  return {locale: null, pathname: normalizedPathname}
}

export function collapseLeadingLocalePrefixes(pathname: string): string {
  let { locale, pathname: rest } = splitLocaleFromPathname(pathname)

  while (locale) {
    ;({locale, pathname: rest} = splitLocaleFromPathname(rest))
  }

  return rest || '/'
}

/**
 * Builds the current page's locale-free href so the switcher can change only
 * the locale prefix while keeping the path, query string, and hash fragment.
 * Any leading locale prefixes are removed so switching never duplicates them.
 */
export function buildLocaleSwitchHref(
  pathname: string,
  search = '',
  hash = ''
): string {
  const normalizedPathname = pathname.startsWith('/')
    ? pathname
    : `/${pathname}`
  const safePathname = collapseLeadingLocalePrefixes(normalizedPathname)
  const safeSearch = search
    ? search.startsWith('?')
      ? search
      : `?${search}`
    : ''
  const safeHash = hash
    ? hash.startsWith('#')
      ? hash
      : `#${hash}`
    : ''

  return `${safePathname}${safeSearch}${safeHash}`
}

/**
 * Returns a safe, locale-free in-app path for the `redirectTo` query param.
 * Absolute URLs, protocol-relative URLs, and duplicate locale prefixes are removed.
 */
export function getSafeRedirectPath(
  value: string | string[] | undefined,
  fallback = '/'
): string {
  if (
    typeof value !== 'string' ||
    !value.startsWith('/') ||
    value.startsWith('//')
  ) {
    return fallback
  }

  try {
    const baseUrl = 'https://rokto-bondhu.local'
    const url = new URL(value, baseUrl)

    if (url.origin !== baseUrl) {
      return fallback
    }

    const pathname = collapseLeadingLocalePrefixes(url.pathname)

    return `${pathname || '/'}${url.search}${url.hash}`
  } catch {
    return fallback
  }
}
