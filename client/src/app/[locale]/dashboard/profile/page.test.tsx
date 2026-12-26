import { NextIntlClientProvider } from 'next-intl'
import type { ReactNode } from 'react'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import enMessages from '../../../../../messages/en.json'
import DashboardProfilePage from './page'

const mocks = vi.hoisted(() => ({
  useDashboard: vi.fn(),
  updateUser: vi.fn(),
  updateOwnProfile: vi.fn(),
  uploadRegistrationAvatar: vi.fn(),
}))

vi.mock('@/features/dashboards/components/dashboard-context', () => ({
  useDashboard: mocks.useDashboard,
}))

vi.mock('@/components/auth/RoleGuard', () => ({
  default: ({ children }: { children: ReactNode }) => children,
}))

vi.mock('@/lib/auth-client', () => ({
  authClient: {
    updateUser: mocks.updateUser,
  },
}))

vi.mock('@/features/dashboards/services/profile', () => ({
  updateOwnProfile: mocks.updateOwnProfile,
  ProfileApiError: class ProfileApiError extends Error {},
}))

vi.mock('@/features/auth/services/registration', () => ({
  uploadRegistrationAvatar: mocks.uploadRegistrationAvatar,
}))

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}))

function renderWithIntl(ui: ReactNode) {
  return render(
    <NextIntlClientProvider locale='en' messages={enMessages}>
      {ui}
    </NextIntlClientProvider>
  )
}

beforeEach(() => {
  mocks.useDashboard.mockReturnValue({
    user: {
      id: 'user-1',
      name: 'Old Name',
      email: 'user@example.com',
    },
    profile: {
      name: 'Old Name',
      avatar: null,
      bloodGroup: 'A+',
      district: 'Bagerhat',
      upazila: 'Bagerhat Sadar',
      searchVisible: true,
      role: 'donor',
      status: 'active',
    },
    role: 'donor',
    isAuthenticated: true,
    isLoading: false,
    updateProfile: vi.fn(),
    handleLogout: vi.fn(),
  })
  mocks.updateUser.mockResolvedValue({ data: { user: { name: 'New Name' } } })
  mocks.updateOwnProfile.mockResolvedValue({
    name: 'New Name',
    avatar: null,
    bloodGroup: 'A+',
    district: 'Bagerhat',
    upazila: 'Bagerhat Sadar',
    searchVisible: true,
    role: 'donor',
    status: 'active',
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

describe('DashboardProfilePage', () => {
  it('updates the name through Better Auth and profile fields through Express', async () => {
    const user = userEvent.setup()
    renderWithIntl(<DashboardProfilePage />)

    await user.click(screen.getByRole('button', { name: /edit profile/i }))

    const nameInput = await screen.findByLabelText(/full name/i)
    await user.clear(nameInput)
    await user.type(nameInput, 'New Name')
    await user.click(screen.getByRole('button', { name: /save changes/i }))

    await waitFor(() => {
      expect(mocks.updateUser).toHaveBeenCalledWith({ name: 'New Name' })
    })
    expect(mocks.updateOwnProfile).toHaveBeenCalledWith({
      avatar: null,
      district: 'Bagerhat',
      upazila: 'Bagerhat Sadar',
      searchVisible: true,
    })
  })

  it('saves the donor search visibility privacy toggle', async () => {
    const user = userEvent.setup()
    renderWithIntl(<DashboardProfilePage />)

    await user.click(screen.getByRole('button', { name: /edit profile/i }))
    const visibilityToggle = await screen.findByRole('checkbox')
    expect(visibilityToggle).toBeChecked()
    await user.click(visibilityToggle)
    expect(visibilityToggle).not.toBeChecked()

    await user.click(screen.getByRole('button', { name: /save changes/i }))

    await waitFor(() => {
      expect(mocks.updateOwnProfile).toHaveBeenCalledWith({
        avatar: null,
        district: 'Bagerhat',
        upazila: 'Bagerhat Sadar',
        searchVisible: false,
      })
    })
  })
})
