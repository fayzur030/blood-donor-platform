import { NextIntlClientProvider } from 'next-intl'
import type { ReactNode } from 'react'
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import enMessages from '../../../../messages/en.json'
import { MatchedDonorsPanel } from './matched-donors-panel'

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
    getEmergencyRequestMatches: vi.fn(),
    MockDonationRequestApiError,
  }
})

vi.mock('@/features/donations/services/donations', () => ({
  DonationRequestApiError: mocks.MockDonationRequestApiError,
  getEmergencyRequestMatches: mocks.getEmergencyRequestMatches,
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

describe('MatchedDonorsPanel', () => {
  it('shows ranked donors without private contact information', async () => {
    mocks.getEmergencyRequestMatches.mockResolvedValue([
      {
        name: 'First Donor',
        avatar: null,
        bloodGroup: 'A+',
        district: 'Bagerhat',
        upazila: 'Bagerhat Sadar',
        email: 'private@example.com',
      },
      {
        name: 'Second Donor',
        avatar: null,
        bloodGroup: 'O+',
        district: 'Bagerhat',
        upazila: 'Mollahat',
      },
    ])

    renderWithIntl(<MatchedDonorsPanel donationId='request-1' />)

    expect(await screen.findByText('First Donor')).toBeInTheDocument()
    expect(screen.getByText('Second Donor')).toBeInTheDocument()
    expect(screen.queryByText('private@example.com')).not.toBeInTheDocument()
    expect(mocks.getEmergencyRequestMatches).toHaveBeenCalledWith(
      'request-1',
      expect.any(AbortSignal)
    )
  })

  it('hides matching results from unauthorized users', async () => {
    mocks.getEmergencyRequestMatches.mockRejectedValue(
      new mocks.MockDonationRequestApiError('Forbidden', 403)
    )

    renderWithIntl(<MatchedDonorsPanel donationId='request-1' />)

    await vi.waitFor(() => {
      expect(screen.queryByText('Matched donors')).not.toBeInTheDocument()
    })
  })

  it('shows an empty state when no donors match', async () => {
    mocks.getEmergencyRequestMatches.mockResolvedValue([])

    renderWithIntl(<MatchedDonorsPanel donationId='request-1' />)

    expect(
      await screen.findByText(
        'No compatible active donors were found for this request.'
      )
    ).toBeInTheDocument()
  })

  it('shows an error state when matching fails', async () => {
    mocks.getEmergencyRequestMatches.mockRejectedValue(
      new mocks.MockDonationRequestApiError('Server error', 500)
    )

    renderWithIntl(<MatchedDonorsPanel donationId='request-1' />)

    expect(
      await screen.findByText('Server error')
    ).toBeInTheDocument()
  })
})
