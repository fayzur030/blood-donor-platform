import { NextIntlClientProvider } from 'next-intl'
import type { ReactNode } from 'react'
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import enMessages from '../../../../messages/en.json'
import AllUsersPage from '@/app/[locale]/dashboard/all-users/page'
import type { ManagedUserItem } from '@/types/admin'
import { RequestWorkQueue } from './request-work-queue'
import type { Pagination } from '@/types/api'
import type { DonationRequestRecord } from '@/types/donation'

function renderWithIntl(ui: ReactNode) {
  return render(
    <NextIntlClientProvider locale='en' messages={enMessages}>
      {ui}
    </NextIntlClientProvider>
  )
}

const {
  mockReplace,
  mockRefresh,
  mockUseDashboard,
  mockGetAllUsers,
  mockUpdateUserRole,
  mockUpdateUserStatus,
  mockGetAllDonationRequests,
  mockUpdateDonationRequestStatus,
  mockDeleteDonationRequest,
} = vi.hoisted(() => ({
  mockReplace: vi.fn(),
  mockRefresh: vi.fn(),
  mockUseDashboard: vi.fn(),
  mockGetAllUsers: vi.fn(),
  mockUpdateUserRole: vi.fn(),
  mockUpdateUserStatus: vi.fn(),
  mockGetAllDonationRequests: vi.fn(),
  mockUpdateDonationRequestStatus: vi.fn(),
  mockDeleteDonationRequest: vi.fn(),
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
  usePathname: () => '/dashboard/all-users',
  useRouter: () => ({ replace: mockReplace, refresh: mockRefresh }),
}))

vi.mock('@/features/dashboards/components/dashboard-context', () => ({
  useDashboard: mockUseDashboard,
}))

vi.mock('@/features/admin/services/admin-users', () => ({
  AdminUserApiError: class AdminUserApiError extends Error {},
  getAllUsers: mockGetAllUsers,
  updateUserRole: mockUpdateUserRole,
  updateUserStatus: mockUpdateUserStatus,
}))

vi.mock('@/features/donations/services/donations', () => ({
  DonationRequestApiError: class DonationRequestApiError extends Error {},
  getAllDonationRequests: mockGetAllDonationRequests,
  updateDonationRequestStatus: mockUpdateDonationRequestStatus,
  deleteDonationRequest: mockDeleteDonationRequest,
}))

vi.mock('@/features/donations/components/edit-donation-request-dialog', () => ({
  EditDonationRequestDialog: () => null,
}))

vi.mock('@/features/donations/components/view-donation-request-dialog', () => ({
  ViewDonationRequestDialog: () => null,
}))

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() },
}))

vi.mock('@/lib/blood-groups', () => ({
  BLOOD_GROUPS: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'],
  formatBloodGroup: (bloodGroup: string) => bloodGroup,
  getBloodGroupAccessibleLabel: (bloodGroup: string) => bloodGroup,
}))

const currentAdmin: ManagedUserItem = {
  id: 'admin-1',
  profileId: 'admin-profile-1',
  name: 'Current Admin',
  email: 'admin@example.com',
  role: 'admin',
  status: 'active',
}

const volunteerUser: ManagedUserItem = {
  id: 'volunteer-1',
  profileId: 'volunteer-profile-1',
  name: 'Volunteer User',
  email: 'volunteer@example.com',
  role: 'volunteer',
  status: 'active',
}

const donorUser: ManagedUserItem = {
  id: 'donor-auth-1',
  profileId: '507f1f77bcf86cd799439099',
  name: 'Donor User',
  email: 'donor@example.com',
  role: 'donor',
  status: 'active',
}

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
  status: 'pending',
}

const pagination: Pagination = {
  page: 1,
  limit: 10,
  total: 1,
  totalPages: 1,
}

function setAdminDashboardContext() {
  mockUseDashboard.mockReturnValue({
    user: {
      id: currentAdmin.id,
      name: currentAdmin.name,
      email: currentAdmin.email,
    },
    profile: {
      avatar: null,
      bloodGroup: null,
      district: null,
      upazila: null,
      role: 'admin',
      status: 'active',
    },
    role: 'admin',
    isAuthenticated: true,
    isLoading: false,
    updateProfile: vi.fn(),
    handleLogout: vi.fn().mockResolvedValue(undefined),
  })
}

function getMobileUsersRegion(container: HTMLElement) {
  const region = container.querySelector<HTMLElement>('[class~="md:hidden"]')
  if (!region) throw new Error('Mobile users list was not rendered')
  return region
}

function getMobileRequestCards(container: HTMLElement) {
  const cards = container.querySelector<HTMLElement>(
    '[aria-label="Donation request work queue cards"]'
  )
  if (!cards) throw new Error('Mobile donation request cards were not rendered')
  return cards
}

describe('mobile action permissions', () => {
  beforeEach(() => {
    mockReplace.mockReset()
    mockRefresh.mockReset()
    mockUseDashboard.mockReset()
    mockGetAllUsers.mockReset()
    mockUpdateUserRole.mockReset().mockResolvedValue(undefined)
    mockUpdateUserStatus.mockReset().mockResolvedValue(undefined)
    mockGetAllDonationRequests.mockReset()
    mockGetAllDonationRequests.mockResolvedValue({
      requests: [request],
      pagination,
    })
    mockUpdateDonationRequestStatus.mockReset().mockResolvedValue(undefined)
    mockDeleteDonationRequest.mockReset().mockResolvedValue(undefined)
    setAdminDashboardContext()
  })

  afterEach(() => {
    cleanup()
  })

  it('hides the current admin actions and offers only permitted role changes for another user', async () => {
    const user = userEvent.setup()
    mockGetAllUsers.mockResolvedValue({
      users: [currentAdmin, volunteerUser],
      page: 1,
      limit: 10,
      total: 2,
      totalPages: 1,
    })

    const { container } = renderWithIntl(<AllUsersPage />)
    await screen.findAllByText('Current Admin')
    const mobileUsers = getMobileUsersRegion(container)

    expect(
      within(mobileUsers).queryByRole('button', {
        name: 'Open actions for Current Admin',
      })
    ).not.toBeInTheDocument()

    await user.click(
      within(mobileUsers).getByRole('button', {
        name: 'Open actions for Volunteer User',
      })
    )
    await waitFor(() => {
      expect(
        within(mobileUsers).getByRole('button', {
          name: 'Open actions for Volunteer User',
        })
      ).toHaveAttribute('aria-expanded', 'true')
    })
    expect(
      screen.getByRole('menuitem', { name: 'Change Role' })
    ).toBeInTheDocument()
    expect(
      screen.getByRole('menuitem', { name: 'Block User' })
    ).toBeInTheDocument()

    await user.click(screen.getByRole('menuitem', { name: 'Change Role' }))
    const roleDialog = screen.getByRole('dialog')
    expect(
      within(roleDialog).getByRole('button', { name: /^Admin/ })
    ).toBeInTheDocument()
    expect(
      within(roleDialog).queryByRole('button', { name: /^Donor/ })
    ).not.toBeInTheDocument()

    await user.click(
      within(roleDialog).getByRole('button', { name: /^Admin/ })
    )
    await user.click(
      within(roleDialog).getByRole('button', { name: 'Confirm Role Change' })
    )

    await waitFor(() => {
      expect(mockUpdateUserRole).toHaveBeenCalledWith('volunteer-1', 'admin')
    })
    expect(mockUpdateUserRole).not.toHaveBeenCalledWith('admin-1', 'donor')
    expect(mockUpdateUserStatus).not.toHaveBeenCalledWith('admin-1', 'blocked')
  })

  it('links only donor users to their donor profile using profileId', async () => {
    const user = userEvent.setup()
    mockGetAllUsers.mockResolvedValue({
      users: [currentAdmin, volunteerUser, donorUser],
      page: 1,
      limit: 10,
      total: 3,
      totalPages: 1,
    })

    const { container } = renderWithIntl(<AllUsersPage />)
    await screen.findAllByText('Donor User')
    const mobileUsers = getMobileUsersRegion(container)

    await user.click(
      within(mobileUsers).getByRole('button', {
        name: 'Open actions for Donor User',
      })
    )
    expect(
      (
        await screen.findByRole('menuitem', {
          name: 'View donor profile for Donor User',
        })
      ).getAttribute('href')
    ).toBe(`/donors/${encodeURIComponent(donorUser.profileId)}`)
    expect(
      screen
        .getByRole('menuitem', {
          name: 'View donor profile for Donor User',
        })
        .getAttribute('href')
    ).not.toBe(`/donors/${donorUser.id}`)

    await user.keyboard('{Escape}')
    await user.click(
      within(mobileUsers).getByRole('button', {
        name: 'Open actions for Volunteer User',
      })
    )
    expect(
      await screen.findByRole('menuitem', { name: 'Block User' })
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('menuitem', {
        name: 'View donor profile for Volunteer User',
      })
    ).not.toBeInTheDocument()
  })

  it('lets volunteers update request status on mobile but hides admin-only actions', async () => {
    const user = userEvent.setup()
    const { container } = renderWithIntl(
      <RequestWorkQueue
        variant='all-requests'
        role='volunteer'
        showFilters={false}
        showPagination={false}
      />
    )
    await screen.findAllByText('Recipient One')
    const mobileCards = getMobileRequestCards(container)

    await user.click(
      within(mobileCards).getByRole('button', {
        name: 'Open actions for Recipient One',
      })
    )
    await waitFor(() => {
      expect(
        within(mobileCards).getByRole('button', {
          name: 'Open actions for Recipient One',
        })
      ).toHaveAttribute('aria-expanded', 'true')
    })

    expect(
      await screen.findByRole('menuitem', {
        name: 'Change donation request for Recipient One to Canceled',
      })
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('menuitem', {
        name: 'Edit',
      })
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('menuitem', {
        name: 'Delete',
      })
    ).not.toBeInTheDocument()

    await user.click(
      await screen.findByRole('menuitem', {
        name: 'Change donation request for Recipient One to Canceled',
      })
    )
    await user.click(screen.getByRole('button', { name: 'Set to Canceled' }))

    await waitFor(() => {
      expect(mockUpdateDonationRequestStatus).toHaveBeenCalledWith(
        'request-1',
        'canceled'
      )
    })
    expect(mockDeleteDonationRequest).not.toHaveBeenCalled()
  })

  it('shows admin request management actions on mobile', async () => {
    const user = userEvent.setup()
    const { container } = renderWithIntl(
      <RequestWorkQueue
        variant='all-requests'
        role='admin'
        showFilters={false}
        showPagination={false}
      />
    )
    await screen.findAllByText('Recipient One')
    const mobileCards = getMobileRequestCards(container)

    await user.click(
      within(mobileCards).getByRole('button', {
        name: 'Open actions for Recipient One',
      })
    )
    await waitFor(() => {
      expect(
        within(mobileCards).getByRole('button', {
          name: 'Open actions for Recipient One',
        })
      ).toHaveAttribute('aria-expanded', 'true')
    })

    expect(
      await screen.findByRole('menuitem', {
        name: 'Edit donation request for Recipient One',
      })
    ).toBeInTheDocument()
    expect(
      await screen.findByRole('menuitem', {
        name: 'Delete donation request for Recipient One',
      })
    ).toBeInTheDocument()
    expect(mockUpdateDonationRequestStatus).not.toHaveBeenCalled()
  })
})
