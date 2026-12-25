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
  vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({ matches: false }))
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe.each(['en', 'bn'] as const)('DonorDetailsPage (%s)', (locale) => {
  it('displays localized donor information and preserves search params', async () => {
    mockLocale.current = locale
    const element = await DonorDetailsPage({
      params: Promise.resolve({ locale, slug: "rahim-uddin" }),
      searchParams: Promise.resolve({
        name: 'Rahim Uddin',
        bloodGroup: 'A+',
        district: 'Dhaka',
        upazila: 'Savar',
        returnTo: '/search?district=Dhaka&upazila=Savar&bloodGroup=A%2B',
      }),
    })
    render(element)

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

  it('shows the localized unavailable state when no donor is selected', async () => {
    mockLocale.current = locale
    const { messagesByLocale } = await import('@/i18n/messages')
    const messages = messagesByLocale[locale] as {
      DonorDetails: { unavailableTitle: string; findDonor: string }
    }
    const element = await DonorDetailsPage({
      params: Promise.resolve({ locale, slug: "rahim-uddin" }),
      searchParams: Promise.resolve({}),
    })
    render(element)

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
