import { NextIntlClientProvider } from 'next-intl'
import type { ReactNode } from 'react'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import enMessages from '../../../../messages/en.json'
import { EmergencyResponsesPanel } from './emergency-responses-panel'

const mocks = vi.hoisted(() => {
  class MockDonationRequestApiError extends Error {
    constructor(
      message: string,
      readonly statusCode: number
    ) {
      super(message)
    }
  }

  return {
    getEmergencyRequestResponses: vi.fn(),
    MockDonationRequestApiError,
  }
})

vi.mock('@/features/donations/services/donations', () => ({
  DonationRequestApiError: mocks.MockDonationRequestApiError,
  getEmergencyRequestResponses: mocks.getEmergencyRequestResponses,
}))

function renderWithIntl(ui: ReactNode) {
  return render(
    <NextIntlClientProvider locale='en' messages={enMessages}>
      {ui}
    </NextIntlClientProvider>
  )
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

describe('EmergencyResponsesPanel', () => {
  it('shows safe response details', async () => {
    mocks.getEmergencyRequestResponses.mockResolvedValue([
      {
        donorId: 'donor-1',
        status: 'accepted',
        respondedAt: '2026-12-25T10:00:00.000Z',
        name: 'Accepted Donor',
        avatar: null,
        bloodGroup: 'A+',
        district: 'Bagerhat',
        upazila: 'Bagerhat Sadar',
        email: 'private@example.com',
      },
      {
        donorId: 'donor-2',
        status: 'rejected',
        respondedAt: '2026-12-25T11:00:00.000Z',
        name: 'Rejected Donor',
        avatar: null,
        bloodGroup: 'O+',
        district: 'Bagerhat',
        upazila: 'Mollahat',
      },
    ])

    renderWithIntl(<EmergencyResponsesPanel donationId='request-1' />)

    expect(await screen.findByText('Accepted Donor')).toBeInTheDocument()
    expect(screen.getByText('Rejected Donor')).toBeInTheDocument()
    expect(screen.getByText('Accepted')).toBeInTheDocument()
    expect(screen.getByText('Rejected')).toBeInTheDocument()
    expect(screen.queryByText('private@example.com')).not.toBeInTheDocument()
  })

  it('hides the panel for unauthorized users', async () => {
    mocks.getEmergencyRequestResponses.mockRejectedValue(
      new mocks.MockDonationRequestApiError('Forbidden', 403)
    )

    renderWithIntl(<EmergencyResponsesPanel donationId='request-1' />)

    await waitFor(() => {
      expect(
        screen.queryByText('Donor responses')
      ).not.toBeInTheDocument()
    })
  })

  it('shows an empty state', async () => {
    mocks.getEmergencyRequestResponses.mockResolvedValue([])

    renderWithIntl(<EmergencyResponsesPanel donationId='request-1' />)

    expect(
      await screen.findByText('No donors have responded yet.')
    ).toBeInTheDocument()
  })
})
