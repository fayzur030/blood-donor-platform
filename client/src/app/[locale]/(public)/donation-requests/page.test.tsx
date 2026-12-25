import { NextIntlClientProvider } from 'next-intl'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import DonationRequestsPage from './page'
import { getLocationDisplayName } from '@/features/auth/data/bangladesh-locations-bn'
import { formatClockTime, formatDate, formatNumber } from '@/i18n/format'
import type { AppLocale } from '@/i18n/routing'
import { createAppTranslator } from '@/i18n/translate'
import type { PublicDonationRequestsResponse } from '@/types/donation'
import bn from '../../../../../messages/bn.json'
import en from '../../../../../messages/en.json'

const mocks = vi.hoisted(() => ({
  getPendingDonationRequests: vi.fn(),
}))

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

vi.mock('@/features/donations/services/donations', () => ({
  DonationRequestApiError: class DonationRequestApiError extends Error {},
  getPendingDonationRequests: mocks.getPendingDonationRequests,
}))

const response: PublicDonationRequestsResponse = {
  requests: [
    {
      id: 'req-1',
      recipientName: 'Amina Khatun',
      bloodGroup: 'A+',
      district: 'Dhaka',
      upazila: 'Savar',
      donationDate: '2026-01-15',
      donationTime: '09:30',
      status: 'pending',
    },
    {
      id: 'req-2',
      recipientName: 'Karim Mia',
      bloodGroup: 'O+',
      district: 'Chattogram',
      upazila: 'Patiya',
      donationDate: '2026-01-16',
      donationTime: '14:00',
      status: 'pending',
    },
  ],
  pagination: { page: 1, limit: 9, total: 12, totalPages: 2 },
}

function renderWithLocale(locale: AppLocale, children: ReactNode) {
  return render(
    <NextIntlClientProvider
      locale={locale}
      messages={locale === 'bn' ? bn : en}
    >
      {children}
    </NextIntlClientProvider>
  )
}

beforeEach(() => {
  mocks.getPendingDonationRequests.mockReset()
  vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({ matches: false }))
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe.each(['en', 'bn'] as const)('DonationRequestsPage (%s)', (locale) => {
  it('renders localized request cards and pagination', async () => {
    const t = createAppTranslator(locale)
    mocks.getPendingDonationRequests.mockResolvedValue(response)

    renderWithLocale(locale, <DonationRequestsPage />)

    expect(
      screen.getByRole('heading', { name: t('DonationRequests.title') })
    ).toBeInTheDocument()
    expect(await screen.findByText('Amina Khatun')).toBeInTheDocument()
    expect(screen.getByText('Karim Mia')).toBeInTheDocument()
    expect(
      screen.getByText(getLocationDisplayName('Savar', 'Dhaka', locale))
    ).toBeInTheDocument()
    expect(
      screen.getByText(getLocationDisplayName('Patiya', 'Chattogram', locale))
    ).toBeInTheDocument()
    expect(
      screen.getByText(formatDate('2026-01-15', locale))
    ).toBeInTheDocument()
    expect(
      screen.getByText(formatClockTime('09:30', locale))
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        t('DonationRequests.showingOther', {
          start: formatNumber(1, locale),
          end: formatNumber(9, locale),
          total: formatNumber(12, locale),
        })
      )
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        t('DonationRequests.pageOf', {
          page: formatNumber(1, locale),
          totalPages: formatNumber(2, locale),
        })
      )
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: t('DonationRequests.previous') })
    ).toBeDisabled()
    expect(
      screen.getByRole('button', { name: t('DonationRequests.next') })
    ).toBeEnabled()
    expect(
      screen.getAllByRole('link', {
        name: t('DonationRequests.card.viewDetails'),
      })
    ).toHaveLength(2)
  })

  it('renders localized empty and error states', async () => {
    const t = createAppTranslator(locale)
    mocks.getPendingDonationRequests.mockResolvedValueOnce({
      requests: [],
      pagination: { page: 1, limit: 9, total: 0, totalPages: 1 },
    })

    renderWithLocale(locale, <DonationRequestsPage />)

    expect(
      await screen.findByRole('heading', {
        name: t('DonationRequests.emptyTitle'),
      })
    ).toBeInTheDocument()
    expect(
      screen.getByText(t('DonationRequests.emptyDescription'))
    ).toBeInTheDocument()
    cleanup()

    mocks.getPendingDonationRequests.mockRejectedValueOnce(
      new Error('network down')
    )
    renderWithLocale(locale, <DonationRequestsPage />)

    await waitFor(() => {
      expect(
        screen.getByRole('heading', {
          name: t('DonationRequests.errorTitle'),
        })
      ).toBeInTheDocument()
    })
    expect(
      screen.getByText(t('DonationRequests.errorFallback'))
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: t('DonationRequests.tryAgain') })
    ).toBeInTheDocument()
  })
})
