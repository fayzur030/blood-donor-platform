import { NextIntlClientProvider } from 'next-intl'
import type { ReactNode } from 'react'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import enMessages from '../../../../messages/en.json'
import { ReportRequestDialog } from './report-request-dialog'

const mocks = vi.hoisted(() => ({
  submitReport: vi.fn(),
  success: vi.fn(),
  error: vi.fn(),
}))

vi.mock('@/features/admin/services/reports', () => ({
  ReportApiError: class ReportApiError extends Error {
    constructor(
      message: string,
      readonly statusCode: number
    ) {
      super(message)
    }
  },
  submitReport: mocks.submitReport,
}))

vi.mock('sonner', () => ({
  toast: { success: mocks.success, error: mocks.error },
}))

function renderWithIntl(ui: ReactNode) {
  return render(
    <NextIntlClientProvider locale='en' messages={enMessages}>
      {ui}
    </NextIntlClientProvider>
  )
}

beforeEach(() => {
  mocks.submitReport.mockResolvedValue({
    id: 'report-1',
    status: 'pending',
    createdAt: '2026-12-25T10:00:00.000Z',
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

describe('ReportRequestDialog', () => {
  it('submits a report with the selected reason and details', async () => {
    const user = userEvent.setup()
    renderWithIntl(
      <ReportRequestDialog open={true} onOpenChange={vi.fn()} targetId='request-1' />
    )

    await user.click(screen.getByLabelText('Reason'))
    await user.click(
      await screen.findByRole('option', { name: 'Inaccurate information' })
    )
    await user.type(
      screen.getByLabelText('Details'),
      'The blood group looks wrong.'
    )
    await user.click(screen.getByRole('button', { name: /submit report/i }))

    await waitFor(() => {
      expect(mocks.submitReport).toHaveBeenCalledWith({
        targetType: 'donation_request',
        targetId: 'request-1',
        reason: 'inaccurate_information',
        details: 'The blood group looks wrong.',
      })
    })
    expect(mocks.success).toHaveBeenCalled()
  }, 15000)

  it('shows an error when submission fails', async () => {
    const user = userEvent.setup()
    mocks.submitReport.mockRejectedValue(new Error('Network down'))

    renderWithIntl(
      <ReportRequestDialog open={true} onOpenChange={vi.fn()} targetId='request-1' />
    )

    await user.click(screen.getByLabelText('Reason'))
    await user.click(await screen.findByRole('option', { name: 'Other' }))
    await user.click(screen.getByRole('button', { name: /submit report/i }))

    expect(
      await screen.findByText('Report could not be submitted. Please try again.')
    ).toBeInTheDocument()
  }, 15000)
})
