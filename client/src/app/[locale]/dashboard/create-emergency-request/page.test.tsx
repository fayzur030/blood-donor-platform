import { NextIntlClientProvider } from 'next-intl'
import type { ReactNode } from 'react'
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import enMessages from '../../../../../messages/en.json'
import CreateEmergencyRequestPage from './page'

function renderWithIntl(ui: ReactNode) {
  return render(
    <NextIntlClientProvider locale='en' messages={enMessages}>
      {ui}
    </NextIntlClientProvider>
  )
}

const { mockUseDashboard } = vi.hoisted(() => ({
  mockUseDashboard: vi.fn(),
}))

vi.mock('@/i18n/navigation', () => ({
  usePathname: () => '/dashboard/create-emergency-request',
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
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

beforeEach(() => {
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
      status: 'active',
    },
    role: 'donor',
    isAuthenticated: true,
    isLoading: false,
    updateProfile: vi.fn(),
    handleLogout: vi.fn(),
  })
})

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe('CreateEmergencyRequestPage', () => {
  it('shows emergency-only fields for active users', () => {
    renderWithIntl(<CreateEmergencyRequestPage />)

    expect(
      screen.getByRole('button', { name: /submit emergency request/i })
    ).toBeInTheDocument()
    expect(screen.getByLabelText(/required blood units/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/urgency level/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/expiration date/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/contact information/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/emergency description/i)).toBeInTheDocument()
  })

  it('shows a blocked-account warning instead of the form', () => {
    mockUseDashboard.mockReturnValue({
      user: null,
      profile: {
        name: null,
        avatar: null,
        bloodGroup: null,
        district: null,
        upazila: null,
        role: 'donor',
        status: 'blocked',
      },
      role: 'donor',
      isAuthenticated: true,
      isLoading: false,
      updateProfile: vi.fn(),
      handleLogout: vi.fn(),
    })

    renderWithIntl(<CreateEmergencyRequestPage />)

    expect(screen.getByRole('alert')).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /submit emergency request/i })
    ).not.toBeInTheDocument()
  })
})
