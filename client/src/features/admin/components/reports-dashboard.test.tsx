import { NextIntlClientProvider } from 'next-intl'
import type { ReactNode } from 'react'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import enMessages from '../../../../messages/en.json'
import { ReportsDashboard } from './reports-dashboard'

const mocks = vi.hoisted(() => ({
  getAdminReports: vi.fn(),
  updateReportStatus: vi.fn(),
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
  getAdminReports: mocks.getAdminReports,
  updateReportStatus: mocks.updateReportStatus,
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

const report = {
  id: '507f1f77bcf86cd799439011',
  targetType: 'donation_request' as const,
  targetId: '507f1f77bcf86cd799439099',
  reason: 'inaccurate_information' as const,
  details: 'Wrong blood group.',
  status: 'pending' as const,
  createdAt: '2026-12-25T10:00:00.000Z',
  updatedAt: '2026-12-25T10:00:00.000Z',
  reporter: {
    id: '507f1f77bcf86cd799439001',
    name: 'Reporter Name',
    email: 'reporter@example.com',
  },
}

beforeEach(() => {
  mocks.getAdminReports.mockResolvedValue({
    reports: [report],
    pagination: { page: 1, limit: 10, total: 1, totalPages: 1 },
  })
  mocks.updateReportStatus.mockResolvedValue({
    ...report,
    status: 'reviewed',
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

describe('ReportsDashboard', () => {
  it('shows admin report details', async () => {
    renderWithIntl(<ReportsDashboard />)

    expect(await screen.findByText('reporter@example.com')).toBeInTheDocument()
    expect(screen.getByText('Inaccurate information')).toBeInTheDocument()
    expect(screen.getByText('Pending')).toBeInTheDocument()
  })

  it('updates report status from the details dialog', async () => {
    const user = userEvent.setup()
    renderWithIntl(<ReportsDashboard />)

    await user.click(await screen.findByRole('button', { name: /view/i }))
    expect(await screen.findByText('Wrong blood group.')).toBeInTheDocument()

    await user.click(screen.getByLabelText('New status'))
    await user.click(await screen.findByRole('option', { name: 'Reviewed' }))
    await user.click(screen.getByRole('button', { name: /update status/i }))

    await waitFor(() => {
      expect(mocks.updateReportStatus).toHaveBeenCalledWith(report.id, 'reviewed')
    })
    expect(mocks.success).toHaveBeenCalled()
  })

  it('shows an empty state', async () => {
    mocks.getAdminReports.mockResolvedValue({
      reports: [],
      pagination: { page: 1, limit: 10, total: 0, totalPages: 1 },
    })

    renderWithIntl(<ReportsDashboard />)

    expect(await screen.findByText('No reports found')).toBeInTheDocument()
  })

  it('shows an error state', async () => {
    mocks.getAdminReports.mockRejectedValue(new Error('Network down'))

    renderWithIntl(<ReportsDashboard />)

    expect(
      await screen.findByText('Reports could not be loaded. Please try again.')
    ).toBeInTheDocument()
  })
})
