import { NextIntlClientProvider } from 'next-intl'
import type { ReactNode } from 'react'
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import enMessages from '../../../../../messages/en.json'
import type { DonationRequestRecord } from '@/types/donation'
import { DonorDashboardHome } from './donor-dashboard'

function renderWithIntl(ui: ReactNode) {
  return render(
    <NextIntlClientProvider locale='en' messages={enMessages}>
      {ui}
    </NextIntlClientProvider>
  )
}

const { mockGetMyDonationRequests, mockUpdateDonationRequestStatus, mockUseDashboard } =
  vi.hoisted(() => ({
    mockGetMyDonationRequests: vi.fn(),
    mockUpdateDonationRequestStatus: vi.fn(),
    mockUseDashboard: vi.fn(),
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
  usePathname: () => '/dashboard',
  useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }),
}))

vi.mock('../dashboard-context', () => ({
  useDashboard: mockUseDashboard,
}))

vi.mock('../dashboard-welcome', () => ({
  DashboardWelcome: () => <div>Dashboard welcome</div>,
}))

vi.mock('@/features/funding/components/funding-checkout-dialog', () => ({
  FundingCheckoutDialog: ({ trigger }: { trigger: ReactNode }) => trigger,
}))

vi.mock('@/features/donations/components/edit-donation-request-dialog', () => ({
  EditDonationRequestDialog: () => null,
}))

vi.mock('@/features/donations/components/view-donation-request-dialog', () => ({
  ViewDonationRequestDialog: () => null,
}))

vi.mock('@/features/donations/services/donations', () => ({
  DonationRequestApiError: class DonationRequestApiError extends Error {},
  deleteDonationRequest: vi.fn(),
  getMyDonationRequests: mockGetMyDonationRequests,
  updateDonationRequestStatus: mockUpdateDonationRequestStatus,
}))

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() },
}))

const request: DonationRequestRecord = {
  id: 'request-1',
  requesterName: 'Request Owner',
  requesterEmail: 'owner@example.com',
  recipientName: 'Recipient One',
  bloodGroup: 'A+',
  district: 'Dhaka',
  upazila: 'Savar',
  hospitalName: 'Community Hospital',
  fullAddress: '1 Main Street',
  donationDate: '2026-12-25',
  donationTime: '10:00',
  requestMessage: 'Urgent request',
  status: 'inprogress',
}

function setDashboardContext() {
  mockUseDashboard.mockReturnValue({
    user: {
      id: 'donor-1',
      name: 'Test Donor',
      email: 'donor@example.com',
    },
    profile: {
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
    handleLogout: vi.fn().mockResolvedValue(undefined),
  })
}

describe('DonorDashboardHome responsive table', () => {
  beforeEach(() => {
    mockGetMyDonationRequests.mockReset().mockResolvedValue({
      requests: [request],
      pagination: { page: 1, limit: 3, total: 7, totalPages: 3 },
    })
    mockUpdateDonationRequestStatus.mockReset().mockResolvedValue(undefined)
    mockUseDashboard.mockReset()
    setDashboardContext()
  })

  afterEach(() => {
    cleanup()
  })

  it('renders mobile request cards alongside the desktop table and keeps request actions available', async () => {
    const user = userEvent.setup()
    const { container } = renderWithIntl(<DonorDashboardHome />)

    await screen.findByText('Latest Donation Requests')
    await waitFor(() => {
      expect(screen.getAllByText('Recipient One')).toHaveLength(2)
    })
    expect(mockGetMyDonationRequests).toHaveBeenCalledWith(
      { page: 1, limit: 3 },
      expect.any(AbortSignal)
    )
    expect(screen.getByText('7')).toBeInTheDocument()

    const mobileCards = container.querySelector<HTMLElement>(
      '[class~="md:hidden"]'
    )
    const desktopTableWrapper = container.querySelector<HTMLElement>(
      '[class~="md:block"]'
    )

    if (!mobileCards || !desktopTableWrapper) {
      throw new Error('Responsive request table regions were not rendered')
    }

    expect(mobileCards).toHaveClass('space-y-3')
    expect(desktopTableWrapper).toHaveClass('hidden')
    expect(within(desktopTableWrapper).getByRole('table')).toBeInTheDocument()
    expect(within(mobileCards).getByText('Recipient One')).toBeInTheDocument()
    expect(within(mobileCards).getByText('Community Hospital')).toBeInTheDocument()
    expect(within(mobileCards).getByText('A+')).toBeInTheDocument()
    expect(within(mobileCards).getByText(/Savar/)).toBeInTheDocument()

    await user.click(
      within(mobileCards).getByRole('button', {
        name: 'Open actions for Recipient One',
      })
    )

    expect(
      await screen.findByRole('menuitem', { name: 'View' })
    ).toBeInTheDocument()
    expect(
      screen.getByRole('menuitem', { name: 'Edit' })
    ).toBeInTheDocument()
    expect(
      screen.getByRole('menuitem', { name: 'Delete' })
    ).toBeInTheDocument()
    expect(
      screen.getByRole('menuitem', { name: 'Done' })
    ).toBeInTheDocument()
    expect(
      screen.getByRole('menuitem', { name: 'Cancel' })
    ).toBeInTheDocument()

    await user.click(screen.getByRole('menuitem', { name: 'Done' }))

    await waitFor(() => {
      expect(mockUpdateDonationRequestStatus).toHaveBeenCalledWith(
        'request-1',
        'done'
      )
    })
  })
})
