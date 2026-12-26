import { cleanup, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import DonorDetailsPage from './page'
import {
  getDistrictDisplayName,
  getLocationDisplayName,
  getUpazilaDisplayName,
} from '@/features/auth/data/bangladesh-locations-bn'
import { getBloodGroupAccessibleLabel } from '@/lib/blood-groups'
import type { AppLocale } from '@/i18n/routing'

const mockLocale = vi.hoisted(() => ({ current: 'en' as AppLocale }))
const mockCookie = vi.hoisted(() => ({ value: '' }))
const mocks = vi.hoisted(() => ({
  getPublicDonor: vi.fn(),
}))

vi.mock('next/headers', () => ({
  cookies: async () => ({
    toString: () => mockCookie.value,
  }),
}))

vi.mock('@/features/donors/services/donors', () => ({
  getPublicDonor: mocks.getPublicDonor,
}))

vi.mock('next-intl/server', async () => {
  const { createTranslator } = await import('next-intl')
  const { messagesByLocale } = await import('@/i18n/messages')
  return {
    getTranslations: async (namespace?: string) =>
      createTranslator({
        locale: mockLocale.current,
        messages: messagesByLocale[mockLocale.current],
        namespace: namespace as never,
      }),
  }
})

vi.mock('@/i18n/navigation', () => ({
  Link: ({
    href,
    children,
    ...props
  }: {
    href: string
    children: ReactNode
  }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}))

beforeEach(() => {
  mocks.getPublicDonor.mockReset()
  mockCookie.value = ''
  vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({ matches: false }))
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe.each(['en', 'bn'] as const)('DonorDetailsPage (%s)', (locale) => {
  it('loads localized public donor information by opaque id and preserves the safe return path', async () => {
    mockLocale.current = locale
    const donorId = '507f1f77bcf86cd799439030'
    mocks.getPublicDonor.mockResolvedValue({
      id: donorId,
      name: 'Rahim Uddin',
      avatar: null,
      bloodGroup: 'A+',
      district: 'Dhaka',
      upazila: 'Savar',
    })

    const element = await DonorDetailsPage({
      params: Promise.resolve({ locale, slug: donorId }),
      searchParams: Promise.resolve({
        returnTo: '/search?district=Dhaka&upazila=Savar&bloodGroup=A%2B',
      }),
    })
    render(element)

    expect(mocks.getPublicDonor).toHaveBeenCalledWith(donorId, undefined)
    expect(
      screen.getByRole('heading', { name: 'Rahim Uddin' })
    ).toBeInTheDocument()
    expect(
      screen.getByText(getLocationDisplayName('Savar', 'Dhaka', locale))
    ).toBeInTheDocument()
    expect(
      screen.getByText(getDistrictDisplayName('Dhaka', locale))
    ).toBeInTheDocument()
    expect(
      screen.getByText(getUpazilaDisplayName('Savar', locale))
    ).toBeInTheDocument()
    expect(
      screen.getAllByText(getBloodGroupAccessibleLabel('A+', locale)).length
    ).toBeGreaterThan(0)

    const backLinks = screen.getAllByRole('link', { name: /./ })
    expect(
      backLinks.some(
        (link) =>
          link.getAttribute('href') ===
          '/search?district=Dhaka&upazila=Savar&bloodGroup=A%2B'
      )
    ).toBe(true)
  })

  it('forwards the incoming session cookie so owners and admins can load hidden profiles', async () => {
    mockLocale.current = locale
    mockCookie.value = 'better-auth.session_token=test-session'
    const donorId = '507f1f77bcf86cd799439030'
    mocks.getPublicDonor.mockResolvedValue({
      id: donorId,
      name: 'Private Donor',
      avatar: null,
      bloodGroup: 'B+',
      district: 'Dhaka',
      upazila: 'Savar',
    })

    const element = await DonorDetailsPage({
      params: Promise.resolve({ locale, slug: donorId }),
      searchParams: Promise.resolve({}),
    })
    render(element)

    expect(mocks.getPublicDonor).toHaveBeenCalledWith(donorId, {
      cookie: 'better-auth.session_token=test-session',
    })
    expect(
      screen.getByRole('heading', { name: 'Private Donor' })
    ).toBeInTheDocument()
  })

  it('shows the localized unavailable state when the donor is not publicly visible', async () => {
    mockLocale.current = locale
    mocks.getPublicDonor.mockRejectedValue(new Error('Donor profile not found.'))
    const { messagesByLocale } = await import('@/i18n/messages')
    const messages = messagesByLocale[locale] as {
      DonorDetails: { unavailableTitle: string; findDonor: string }
    }
    const element = await DonorDetailsPage({
      params: Promise.resolve({
        locale,
        slug: '507f1f77bcf86cd799439030',
      }),
      searchParams: Promise.resolve({
        name: 'Private Donor',
        bloodGroup: 'A+',
        district: 'Dhaka',
        upazila: 'Savar',
      }),
    })
    render(element)

    expect(
      screen.queryByText('Private Donor')
    ).not.toBeInTheDocument()
    expect(
      screen.getByRole('heading', {
        name: messages.DonorDetails.unavailableTitle,
      })
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: messages.DonorDetails.findDonor })
    ).toHaveAttribute('href', '/search')
  })
})
