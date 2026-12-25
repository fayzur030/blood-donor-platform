import { NextIntlClientProvider } from 'next-intl'
import type { ReactNode } from 'react'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import enMessages from '../../../../messages/en.json'
import { EmergencyRequestsPage } from './emergency-requests-page'
import { EmergencyRequestsFilters } from './emergency-requests-filters'

const mocks = vi.hoisted(() => ({
  getEmergencyDonationRequests: vi.fn(),
}))

vi.mock('@/features/donations/services/donations', () => ({
  DonationRequestApiError: class DonationRequestApiError extends Error {
    constructor(
      message: string,
      readonly statusCode: number
    ) {
      super(message)
    }
  },
  getEmergencyDonationRequests: mocks.getEmergencyDonationRequests,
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

function renderWithIntl(ui: ReactNode) {
  return render(
    <NextIntlClientProvider locale='en' messages={enMessages}>
      {ui}
    </NextIntlClientProvider>
  )
}

function makeRequest(id: string, recipientName: string, expiresAt: string) {
  return {
    id,
    recipientName,
    bloodGroup: 'A+',
    district: 'Bagerhat',
    upazila: 'Bagerhat Sadar',
    donationDate: '2030-01-01',
    donationTime: '10:30',
    requestType: 'emergency' as const,
    urgencyLevel: 'critical' as const,
    expiresAt,
    status: 'pending' as const,
  }
}

beforeEach(() => {
  vi.stubGlobal(
    'matchMedia',
    vi.fn().mockReturnValue({
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })
  )
})

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
  vi.unstubAllGlobals()
})

describe('EmergencyRequestsPage', () => {
  it('shows active requests and hides expired ones', async () => {
    mocks.getEmergencyDonationRequests.mockResolvedValue({
      requests: [
        makeRequest('active', 'Active Recipient', '2999-01-01T00:00:00.000Z'),
        makeRequest('expired', 'Expired Recipient', '2000-01-01T00:00:00.000Z'),
      ],
      pagination: { page: 1, limit: 9, total: 1, totalPages: 1 },
    })

    renderWithIntl(<EmergencyRequestsPage />)

    expect(await screen.findByText('Active Recipient')).toBeInTheDocument()
    expect(screen.queryByText('Expired Recipient')).not.toBeInTheDocument()
    expect(screen.getByText('Critical')).toBeInTheDocument()
    expect(mocks.getEmergencyDonationRequests).toHaveBeenCalledWith(
      {},
      { page: 1, limit: 9 },
      expect.any(AbortSignal)
    )
  })

  it('shows a loading state while requests are loading', () => {
    mocks.getEmergencyDonationRequests.mockReturnValue(new Promise(() => {}))

    renderWithIntl(<EmergencyRequestsPage />)

    expect(
      screen.getByRole('status', { name: /loading emergency blood requests/i })
    ).toBeInTheDocument()
  })

  it('shows an empty state when no requests are returned', async () => {
    mocks.getEmergencyDonationRequests.mockResolvedValue({
      requests: [],
      pagination: { page: 1, limit: 9, total: 0, totalPages: 1 },
    })

    renderWithIntl(<EmergencyRequestsPage />)

    expect(
      await screen.findByText('No active emergency requests')
    ).toBeInTheDocument()
  })

  it('shows an error state when the API fails', async () => {
    mocks.getEmergencyDonationRequests.mockRejectedValue(
      new Error('Network down')
    )

    renderWithIntl(<EmergencyRequestsPage />)

    expect(
      await screen.findByText('Emergency blood requests could not be loaded. Please try again.')
    ).toBeInTheDocument()
  })
})

describe('EmergencyRequestsFilters', () => {
  it('offers a reset action when filters are active', async () => {
    const user = userEvent.setup()
    const onReset = vi.fn()

    renderWithIntl(
      <EmergencyRequestsFilters
        filters={{ bloodGroup: 'A+' }}
        onChange={vi.fn()}
        onReset={onReset}
        isLoading={false}
      />
    )

    await user.click(screen.getByRole('button', { name: /clear filters/i }))
    await waitFor(() => expect(onReset).toHaveBeenCalledTimes(1))
  })
})
