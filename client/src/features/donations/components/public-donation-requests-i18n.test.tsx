import { NextIntlClientProvider } from 'next-intl'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { DonationRequestDetails } from './donation-request-details'
import { PublicDonationRequestCard } from './public-donation-request-card'
import { getLocationDisplayName } from '@/features/auth/data/bangladesh-locations-bn'
import { getBloodGroupAccessibleLabel } from '@/lib/blood-groups'
import { formatClockTime, formatDate } from '@/i18n/format'
import type { AppLocale } from '@/i18n/routing'
import { createAppTranslator } from '@/i18n/translate'
import type { DonationRequestRecord } from '@/types/donation'
import bn from '../../../../messages/bn.json'
import en from '../../../../messages/en.json'

const mocks = vi.hoisted(() => ({
  getDonationRequest: vi.fn(),
  confirmDonationInterest: vi.fn(),
  getOwnProfile: vi.fn(),
  routerReplace: vi.fn(),
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
}))

vi.mock('@/i18n/navigation', () => {
  const router = { replace: mocks.routerReplace }
  return {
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
    usePathname: () => '/donation-requests/req-1',
    useRouter: () => router,
  }
})

vi.mock('@/lib/auth-client', () => ({
  authClient: {
    useSession: () => ({
      data: {
        user: {
          id: 'donor-1',
          name: 'Test Donor',
          email: 'donor@example.com',
        },
      },
      isPending: false,
    }),
  },
}))

vi.mock('@/features/dashboards/services/profile', () => ({
  getOwnProfile: mocks.getOwnProfile,
}))

vi.mock('@/features/donations/services/donations', () => ({
  DonationRequestApiError: class DonationRequestApiError extends Error {
    constructor(message: string) {
      super(message)
      this.name = 'DonationRequestApiError'
    }
  },
  getDonationRequest: mocks.getDonationRequest,
  confirmDonationInterest: mocks.confirmDonationInterest,
}))

vi.mock('sonner', () => ({
  toast: { success: mocks.toastSuccess, error: mocks.toastError },
}))

const request: DonationRequestRecord = {
  id: 'req-1',
  requesterName: 'Requester One',
  requesterEmail: 'requester@example.com',
  recipientName: 'Amina Khatun',
  bloodGroup: 'A+',
  district: 'Dhaka',
  upazila: 'Savar',
  hospitalName: 'Dhaka Medical College Hospital',
  fullAddress: 'Ward 12, Road 4, Savar',
  donationDate: '2026-01-15',
  donationTime: '09:30',
  requestMessage: 'Urgent blood needed.',
  contactInfo: '01700000000',
  status: 'pending',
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
  mocks.getDonationRequest.mockReset()
  mocks.confirmDonationInterest.mockReset()
  mocks.getOwnProfile.mockReset()
  mocks.routerReplace.mockReset()
  mocks.toastSuccess.mockReset()
  mocks.toastError.mockReset()
  vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({ matches: false }))
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe.each(['en', 'bn'] as const)('Public donation request card (%s)', (locale) => {
  it('renders localized date, time, status, blood group, and location', () => {
    const t = createAppTranslator(locale)
    renderWithLocale(
      locale,
      <PublicDonationRequestCard request={{ ...request, id: 'public-1' }} />
    )

    expect(
      screen.getByRole('heading', { name: request.recipientName })
    ).toBeInTheDocument()
    expect(
      screen.getByText(getLocationDisplayName('Savar', 'Dhaka', locale))
    ).toBeInTheDocument()
    expect(
      screen.getByText(t('Status.donationRequest.pending'))
    ).toBeInTheDocument()
    expect(
      screen.getByText(formatDate(request.donationDate, locale))
    ).toBeInTheDocument()
    expect(
      screen.getByText(formatClockTime(request.donationTime, locale))
    ).toBeInTheDocument()
    expect(
      screen.getByText(getBloodGroupAccessibleLabel('A+', locale))
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', {
        name: t('DonationRequests.card.viewDetails'),
      })
    ).toHaveAttribute('href', '/donation-requests/public-1')
  })
})

describe.each(['en', 'bn'] as const)(
  'DonationRequestDetails (%s)',
  (locale) => {
    it('renders localized details and the confirmation dialog', async () => {
      const user = userEvent.setup()
      const t = createAppTranslator(locale)
      mocks.getDonationRequest.mockResolvedValue(request)
      mocks.getOwnProfile.mockResolvedValue({ role: 'donor' })
      mocks.confirmDonationInterest.mockResolvedValue({
        ...request,
        status: 'inprogress',
        donorName: 'Test Donor',
      })

      renderWithLocale(locale, <DonationRequestDetails donationId='req-1' />)

      expect(
        await screen.findByRole('heading', {
          name: t('DonationRequestDetails.title', {
            name: request.recipientName,
          }),
        })
      ).toBeInTheDocument()
      expect(screen.getByText(request.contactInfo ?? '')).toBeInTheDocument()
      expect(
        screen.getAllByText(
          getLocationDisplayName('Savar', 'Dhaka', locale)
        ).length
      ).toBeGreaterThan(0)
      expect(
        screen.getByText(formatDate(request.donationDate, locale))
      ).toBeInTheDocument()
      expect(
        screen.getByText(formatClockTime(request.donationTime, locale))
      ).toBeInTheDocument()
      expect(
        screen.getAllByText(getBloodGroupAccessibleLabel('A+', locale)).length
      ).toBeGreaterThan(0)

      await user.click(
        screen.getByRole('button', { name: t('DonationRequestDetails.donate') })
      )

      expect(
        await screen.findByRole('dialog', {
          name: t('DonationRequestDetails.dialogTitle'),
        })
      ).toBeInTheDocument()
      expect(
        screen.getByRole('button', { name: t('Common.actions.cancel') })
      ).toBeInTheDocument()

      await user.click(
        screen.getByRole('button', {
          name: t('DonationRequestDetails.confirmDonation'),
        })
      )

      await waitFor(() => {
        expect(mocks.confirmDonationInterest).toHaveBeenCalledWith('req-1')
      })
      await waitFor(() => {
        expect(mocks.toastSuccess).toHaveBeenCalledWith(
          t('DonationRequestDetails.successToast')
        )
      })
    })
  }
)
