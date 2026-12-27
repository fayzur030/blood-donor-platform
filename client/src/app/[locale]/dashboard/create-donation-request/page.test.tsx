import { NextIntlClientProvider } from 'next-intl'
import type { ReactNode } from 'react'
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import enMessages from '../../../../../messages/en.json'
import CreateDonationRequestPage from './page'

function renderWithIntl(ui: ReactNode) {
  return render(
    <NextIntlClientProvider locale='en' messages={enMessages}>
      {ui}
    </NextIntlClientProvider>
  )
}

const { mockPush, mockReplace, mockUseDashboard } = vi.hoisted(() => ({
  mockPush: vi.fn(),
  mockReplace: vi.fn(),
  mockUseDashboard: vi.fn(),
}))

vi.mock('@/i18n/navigation', () => ({
  usePathname: () => '/dashboard/create-donation-request',
  useRouter: () => ({
    push: mockPush,
    replace: mockReplace,
  }),
}))

vi.mock('@/features/dashboards/components/dashboard-context', () => ({
  useDashboard: mockUseDashboard,
}))

vi.mock('@/features/donations/services/donations', () => ({
  createDonationRequest: vi.fn(),
  DonationRequestApiError: class DonationRequestApiError extends Error {},
}))

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}))

function setDashboardProfile(status: 'active' | 'blocked') {
  mockUseDashboard.mockReturnValue({
    user: {
      id: 'user-1',
      name: 'Test Donor',
      email: 'donor@example.com',
    },
    profile: {
      name: 'Test Donor',
      avatar: null,
      bloodGroup: 'A+',
      district: 'Dhaka',
      upazila: 'Savar',
      role: 'donor',
      status,
    },
    role: 'donor',
    isAuthenticated: true,
    isLoading: false,
    updateProfile: vi.fn(),
    handleLogout: vi.fn(),
  })
}

describe('CreateDonationRequestPage', () => {
  beforeEach(() => {
    mockPush.mockReset()
    mockReplace.mockReset()
    mockUseDashboard.mockReset()
  })

  afterEach(() => {
    cleanup()
  })

  it('shows a blocked-account warning instead of the donation request form', () => {
    setDashboardProfile('blocked')

    renderWithIntl(<CreateDonationRequestPage />)

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Your account is currently blocked. You cannot create a blood donation request. Please contact the administrator for assistance.'
    )
    expect(
      screen.queryByRole('button', { name: /submit request/i })
    ).not.toBeInTheDocument()
    expect(screen.queryByLabelText(/recipient name/i)).not.toBeInTheDocument()
  })

  it('shows the existing donation request form for active users', () => {
    setDashboardProfile('active')

    renderWithIntl(<CreateDonationRequestPage />)

    expect(
      screen.getByRole('button', { name: /submit request/i })
    ).toBeInTheDocument()
    expect(screen.getByLabelText(/recipient name/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/contact information/i)).toBeInTheDocument()
    const requesterName = screen.getByLabelText(/requester name/i)
    const requesterEmail = screen.getByLabelText(/requester email/i)
    expect(requesterName).toHaveValue('Test Donor')
    expect(requesterEmail).toHaveValue('donor@example.com')
    expect(requesterName).toHaveAttribute('readonly')
    expect(requesterEmail).toHaveAttribute('readonly')
    expect(
      screen.queryByLabelText(/required blood units/i)
    ).not.toBeInTheDocument()
    expect(
      screen.queryByLabelText(/expiration date/i)
    ).not.toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})
