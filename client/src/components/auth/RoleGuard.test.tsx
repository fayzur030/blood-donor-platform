import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import RoleGuard from './RoleGuard'
import { useDashboard } from '@/features/dashboards/components/dashboard-context'

const { mockReplace, mockUseDashboard, mockReload } = vi.hoisted(() => ({
  mockReplace: vi.fn(),
  mockUseDashboard: vi.fn(),
  mockReload: vi.fn(),
}))

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: mockReplace }),
}))

vi.mock('@/features/dashboards/components/dashboard-context', () => ({
  useDashboard: mockUseDashboard,
}))

function setDashboardState(
  overrides: Partial<ReturnType<typeof useDashboard>> = {}
) {
  mockUseDashboard.mockReturnValue({
    user: null,
    profile: {
      avatar: null,
      bloodGroup: null,
      district: null,
      upazila: null,
      role: 'donor',
      status: 'active',
    },
    role: 'donor',
    isAuthenticated: true,
    isLoading: false,
    updateProfile: vi.fn(),
    handleLogout: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  })
}

describe('RoleGuard', () => {
  beforeEach(() => {
    mockReplace.mockReset()
    mockUseDashboard.mockReset()
    mockReload.mockReset()

    const originalWindow = window
    vi.stubGlobal(
      'window',
      new Proxy(originalWindow, {
        get(target, property) {
          if (property === 'location') {
            return {
              pathname: '/dashboard/my-donation-requests',
              search: '?status=done',
              hash: '#recent',
              reload: mockReload,
            }
          }
          return Reflect.get(target, property, target)
        },
      })
    )
  })

  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('shows protected content for an authorized user', () => {
    setDashboardState({ role: 'donor' })

    render(
      <RoleGuard allowedRoles={['donor']}>
        <p>Protected content</p>
      </RoleGuard>
    )

    expect(screen.getByText('Protected content')).toBeInTheDocument()
    expect(mockReplace).not.toHaveBeenCalled()
  })

  it('preserves the requested page when redirecting an expired session to login', async () => {
    setDashboardState({ isAuthenticated: false })

    render(
      <RoleGuard allowedRoles={['donor']}>
        <p>Protected content</p>
      </RoleGuard>
    )

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith(
        '/login?redirectTo=%2Fdashboard%2Fmy-donation-requests%3Fstatus%3Ddone%23recent'
      )
    })
  })

  it('prevents inactive users from accessing protected content', () => {
    setDashboardState({
      role: 'donor',
      profile: {
        avatar: null,
        bloodGroup: null,
        district: null,
        upazila: null,
        role: 'donor',
        status: 'blocked',
      },
    })

    render(
      <RoleGuard allowedRoles={['donor']} requireActiveRoles={['donor']}>
        <p>Protected content</p>
      </RoleGuard>
    )

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Your active account is required to access this dashboard.'
    )
    expect(screen.queryByText('Protected content')).not.toBeInTheDocument()
    expect(mockReplace).not.toHaveBeenCalled()
  })

  it('redirects users with the wrong role to the dashboard', async () => {
    setDashboardState({ role: 'donor' })

    render(
      <RoleGuard allowedRoles={['admin']}>
        <p>Protected content</p>
      </RoleGuard>
    )

    expect(screen.queryByText('Protected content')).not.toBeInTheDocument()
    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith('/dashboard')
    })
  })

  it('shows a role error and provides Retry and Sign Out actions when role is missing', async () => {
    const user = userEvent.setup()
    const handleLogout = vi.fn().mockResolvedValue(undefined)
    setDashboardState({ role: null, handleLogout })

    render(
      <RoleGuard allowedRoles={['admin']}>
        <p>Protected content</p>
      </RoleGuard>
    )

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Could not load your dashboard profile'
    )
    expect(screen.queryByText('Protected content')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Retry' }))
    expect(mockReload).toHaveBeenCalledOnce()

    await user.click(screen.getByRole('button', { name: 'Sign Out' }))
    expect(handleLogout).toHaveBeenCalledOnce()
    expect(mockReplace).not.toHaveBeenCalled()
  })
})
