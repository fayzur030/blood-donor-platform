import { NextIntlClientProvider } from 'next-intl'
import type { ReactNode } from 'react'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import enMessages from '../../../../messages/en.json'
import { DonorResponsePanel } from './donor-response-panel'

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
    getMyEmergencyMatch: vi.fn(),
    submitEmergencyDonorResponse: vi.fn(),
    MockDonationRequestApiError,
    success: vi.fn(),
    error: vi.fn(),
  }
})

vi.mock('@/features/donations/services/donations', () => ({
  DonationRequestApiError: mocks.MockDonationRequestApiError,
  getMyEmergencyMatch: mocks.getMyEmergencyMatch,
  submitEmergencyDonorResponse: mocks.submitEmergencyDonorResponse,
}))

vi.mock('sonner', () => ({
  toast: {
    success: mocks.success,
    error: mocks.error,
  },
}))

function renderWithIntl(ui: ReactNode) {
  return render(
    <NextIntlClientProvider locale='en' messages={enMessages}>
      {ui}
    </NextIntlClientProvider>
  )
}

const donor = {
  name: 'Matched Donor',
  avatar: null,
  bloodGroup: 'A+',
  district: 'Bagerhat',
  upazila: 'Bagerhat Sadar',
}

beforeEach(() => {
  mocks.getMyEmergencyMatch.mockResolvedValue({
    donor,
    response: null,
  })
  mocks.submitEmergencyDonorResponse.mockResolvedValue({
    status: 'accepted',
    respondedAt: '2026-12-25T10:00:00.000Z',
  })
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

describe('DonorResponsePanel', () => {
  it('confirms and submits an accepted response', async () => {
    const user = userEvent.setup()
    renderWithIntl(
      <DonorResponsePanel donationId='request-1' canRespond={true} />
    )

    await user.click(await screen.findByRole('button', { name: /accept/i }))
    await user.click(screen.getByRole('button', { name: /^confirm$/i }))

    await waitFor(() => {
      expect(mocks.submitEmergencyDonorResponse).toHaveBeenCalledWith(
        'request-1',
        'accepted'
      )
    })
    expect(mocks.success).toHaveBeenCalled()
  })

  it('submits a rejected response', async () => {
    const user = userEvent.setup()
    renderWithIntl(
      <DonorResponsePanel donationId='request-1' canRespond={true} />
    )

    await user.click(await screen.findByRole('button', { name: /reject/i }))
    await user.click(screen.getByRole('button', { name: /^confirm$/i }))

    await waitFor(() => {
      expect(mocks.submitEmergencyDonorResponse).toHaveBeenCalledWith(
        'request-1',
        'rejected'
      )
    })
  })

  it('shows an existing response and prevents repeat submissions', async () => {
    mocks.getMyEmergencyMatch.mockResolvedValue({
      donor,
      response: {
        status: 'accepted',
        respondedAt: '2026-12-25T10:00:00.000Z',
      },
    })

    renderWithIntl(
      <DonorResponsePanel donationId='request-1' canRespond={true} />
    )

    expect(await screen.findByText('Accepted')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /accept/i })).toBeDisabled()
    expect(screen.getByRole('button', { name: /reject/i })).toBeDisabled()
  })

  it('hides the panel for unauthorized users', async () => {
    mocks.getMyEmergencyMatch.mockRejectedValue(
      new mocks.MockDonationRequestApiError('Forbidden', 403)
    )

    renderWithIntl(
      <DonorResponsePanel donationId='request-1' canRespond={true} />
    )

    await waitFor(() => {
      expect(
        screen.queryByText('Your emergency response')
      ).not.toBeInTheDocument()
    })
  })

  it('shows a loading state', () => {
    mocks.getMyEmergencyMatch.mockReturnValue(new Promise(() => {}))

    renderWithIntl(
      <DonorResponsePanel donationId='request-1' canRespond={true} />
    )

    expect(screen.getByRole('status')).toHaveTextContent(/checking your match/i)
  })
})
