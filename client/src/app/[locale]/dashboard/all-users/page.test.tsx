import { NextIntlClientProvider } from 'next-intl'
import type { ReactNode } from 'react'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import enMessages from '../../../../../messages/en.json'
import AllUsersPage from './page'
import type { ManagedUserItem } from '@/types/admin'

function renderWithIntl(ui: ReactNode) {
  return render(
    <NextIntlClientProvider locale='en' messages={enMessages}>
      {ui}
    </NextIntlClientProvider>
  )
}

const { mockGetAllUsers, mockUpdateUserRole, mockUpdateUserStatus } =
  vi.hoisted(() => ({
    mockGetAllUsers: vi.fn(),
    mockUpdateUserRole: vi.fn(),
    mockUpdateUserStatus: vi.fn(),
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
  useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }),
}))

vi.mock('@/features/dashboards/components/dashboard-context', () => ({
  useDashboard: () => ({
    user: {
      id: 'admin-auth-1',
      name: 'Current Admin',
      email: 'admin@example.com',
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
  }),
}))

vi.mock('@/features/admin/services/admin-users', () => ({
  AdminUserApiError: class AdminUserApiError extends Error {},
  getAllUsers: mockGetAllUsers,
  updateUserRole: mockUpdateUserRole,
  updateUserStatus: mockUpdateUserStatus,
}))

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() },
}))

const hiddenDonor: ManagedUserItem = {
  id: 'hidden-auth-user',
  profileId: '507f1f77bcf86cd799439021',
  name: 'Hidden Donor',
  email: 'hidden@example.com',
  role: 'donor',
  status: 'active',
}

const volunteerUser: ManagedUserItem = {
  id: 'volunteer-auth-user',
  profileId: '507f1f77bcf86cd799439022',
  name: 'Volunteer User',
  email: 'volunteer@example.com',
  role: 'volunteer',
  status: 'active',
}

const adminPage = {
  users: [hiddenDonor],
  page: 1,
  limit: 10,
  total: 1,
  totalPages: 1,
}

describe('Admin All Users flow', () => {
  beforeEach(() => {
    mockGetAllUsers.mockReset().mockResolvedValue(adminPage)
    mockUpdateUserRole.mockReset().mockResolvedValue(undefined)
    mockUpdateUserStatus.mockReset().mockResolvedValue(undefined)
  })

  afterEach(() => {
    cleanup()
  })

  it('renders hidden donors and searches with the admin search query', async () => {
    const user = userEvent.setup()
    renderWithIntl(<AllUsersPage />)

    await screen.findAllByText('Hidden Donor')
    const actionTriggers = screen.getAllByRole('button', {
      name: 'Open actions for Hidden Donor',
    })
    expect(actionTriggers).toHaveLength(2)

    await user.click(actionTriggers[0])
    expect(
      (
        await screen.findByRole('menuitem', {
          name: 'View donor profile for Hidden Donor',
        })
      ).getAttribute('href')
    ).toBe(`/donors/${encodeURIComponent(hiddenDonor.profileId)}`)

    await user.keyboard('{Escape}')
    await user.click(actionTriggers[1])
    expect(
      (
        await screen.findByRole('menuitem', {
          name: 'View donor profile for Hidden Donor',
        })
      ).getAttribute('href')
    ).toBe(`/donors/${encodeURIComponent(hiddenDonor.profileId)}`)

    const searchInput = screen.getByRole('searchbox', {
      name: 'Search users by name, email, or profile details',
    })
    await user.type(searchInput, 'Hidden')

    await waitFor(() => {
      expect(mockGetAllUsers).toHaveBeenLastCalledWith(
        expect.objectContaining({
          search: 'Hidden',
          page: 1,
          limit: 10,
        }),
        expect.anything()
      )
    })
  })

  it('preserves the search while applying the status filter', async () => {
    const user = userEvent.setup()
    renderWithIntl(<AllUsersPage />)

    await screen.findAllByText('Hidden Donor')
    await user.type(
      screen.getByRole('searchbox', {
        name: 'Search users by name, email, or profile details',
      }),
      'Hidden'
    )
    await waitFor(() => {
      expect(mockGetAllUsers).toHaveBeenLastCalledWith(
        expect.objectContaining({ search: 'Hidden' }),
        expect.anything()
      )
    })

    await user.click(screen.getByRole('button', { name: 'Active' }))

    await waitFor(() => {
      expect(mockGetAllUsers).toHaveBeenLastCalledWith(
        expect.objectContaining({
          status: 'active',
          search: 'Hidden',
          page: 1,
          limit: 10,
        }),
        expect.anything()
      )
    })
  })

  it('does not show the donor profile action for non-donor users', async () => {
    const user = userEvent.setup()
    mockGetAllUsers.mockResolvedValueOnce({
      users: [volunteerUser],
      page: 1,
      limit: 10,
      total: 1,
      totalPages: 1,
    })
    renderWithIntl(<AllUsersPage />)

    await screen.findAllByText('Volunteer User')
    await user.click(
      screen.getAllByRole('button', {
        name: 'Open actions for Volunteer User',
      })[0]
    )

    expect(
      await screen.findByRole('menuitem', { name: 'Block User' })
    ).toBeTruthy()
    expect(
      screen.queryByRole('menuitem', {
        name: 'View donor profile for Volunteer User',
      })
    ).toBeNull()
  })
})
