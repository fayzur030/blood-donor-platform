import { describe, expect, it } from 'vitest'

import {
  buildLocaleSwitchHref,
  collapseLeadingLocalePrefixes,
  getSafeRedirectPath,
  splitLocaleFromPathname,
} from './redirects'

describe('locale pathname helpers', () => {
  it('splits a supported locale prefix from the remaining pathname', () => {
    expect(splitLocaleFromPathname('/bn/dashboard/profile')).toEqual({
      locale: 'bn',
      pathname: '/dashboard/profile',
    })
    expect(splitLocaleFromPathname('/en')).toEqual({
      locale: 'en',
      pathname: '/',
    })
    expect(splitLocaleFromPathname('/dashboard')).toEqual({
      locale: null,
      pathname: '/dashboard',
    })
  })

  it('collapses all leading locale prefixes', () => {
    expect(collapseLeadingLocalePrefixes('/en/bn/en/search')).toBe('/search')
    expect(collapseLeadingLocalePrefixes('/bn')).toBe('/')
    expect(collapseLeadingLocalePrefixes('/search')).toBe('/search')
  })
})

describe('buildLocaleSwitchHref', () => {
  it('preserves the current path, query string, and hash without a locale prefix', () => {
    expect(
      buildLocaleSwitchHref(
        '/donation-requests/123',
        '?tab=details&page=2',
        '#request-info'
      )
    ).toBe('/donation-requests/123?tab=details&page=2#request-info')
  })

  it('normalizes leading query/hash markers and root paths', () => {
    expect(buildLocaleSwitchHref('', 'q=blood', 'results')).toBe(
      '/?q=blood#results'
    )
    expect(buildLocaleSwitchHref('/search', '?q=blood', '')).toBe(
      '/search?q=blood'
    )
  })

  it('removes duplicate locale prefixes so switching cannot nest them', () => {
    expect(
      buildLocaleSwitchHref('/en/bn/search', '?q=blood', '#results')
    ).toBe('/search?q=blood#results')
    expect(buildLocaleSwitchHref('/bn', '', '')).toBe('/')
  })
})

describe('getSafeRedirectPath', () => {
  it('keeps locale-free internal paths with their query and hash', () => {
    expect(getSafeRedirectPath('/dashboard/profile?tab=security#details')).toBe(
      '/dashboard/profile?tab=security#details'
    )
  })

  it('removes locale prefixes, including duplicates, before redirecting', () => {
    expect(getSafeRedirectPath('/bn/dashboard?page=2')).toBe('/dashboard?page=2')
    expect(getSafeRedirectPath('/en/bn/en/search?q=blood#results')).toBe(
      '/search?q=blood#results'
    )
    expect(getSafeRedirectPath('/en')).toBe('/')
  })

  it.each([
    undefined,
    ['/en/dashboard'],
    'https://evil.example/dashboard',
    '//evil.example/dashboard',
    '/\\evil.example/dashboard',
    'javascript:alert(1)',
  ])('rejects unsafe or malformed redirect value %j', (value) => {
    expect(getSafeRedirectPath(value)).toBe('/')
  })
})
