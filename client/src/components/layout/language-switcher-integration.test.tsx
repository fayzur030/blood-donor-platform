import { NextIntlClientProvider } from 'next-intl'
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import AuthLayout from '@/app/[locale]/(auth)/layout'
import { DashboardTopbar } from '@/features/dashboards/components/dashboard-topbar'
import en from '../../../messages/en.json'
import { PublicNavbar } from './public-navbar'

const { mockUseDashboard } = vi.hoisted(() => ({
  mockUseDashboard: vi.fn(),
}))

vi.mock('next/navigation', () => ({
  redirect: vi.fn(),
  permanentRedirect: vi.fn(),
  usePathname: () => '/en/dashboard',
  useRouter: () => ({
    replace: vi.fn(),
    push: vi.fn(),
    prefetch: vi.fn(),
    refresh: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
  }),
}))

vi.mock('@/lib/auth-client', () => ({
  authClient: {
    useSession: () => ({ data: null, isPending: false }),
  },
}))

vi.mock('@/features/dashboards/services/profile', () => ({
  getOwnProfile: vi.fn(),
}))

vi.mock('@/features/dashboards/components/dashboard-context', () => ({
  useDashboard: mockUseDashboard,
}))

function renderWithIntl(children: ReactNode) {
  return render(
    <NextIntlClientProvider locale='en' messages={en}>
      {children}
    </NextIntlClientProvider>
  )
}

beforeEach(() => {
  mockUseDashboard.mockReset()
  vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({ matches: false }))
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('LanguageSwitcher layout integration', () => {
  it('is available in the public navbar and mobile navigation menu', async () => {
    const user = userEvent.setup()
    renderWithIntl(<PublicNavbar />)

    expect(
      screen.getByRole('button', {
        name: 'Change language. Current language: English (EN)',
      })
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Open menu' }))

    const dialog = await screen.findByRole('dialog')
    expect(document.body.dataset.publicMobileNavOpen).toBe('true')
    expect(
      within(dialog).getByRole('navigation', { name: 'Mobile primary' })
    ).toBeInTheDocument()
    expect(
      within(dialog).getByRole('button', { name: 'Login' })
    ).toHaveAttribute('href', '/en/login')
    expect(
      within(dialog).getByRole('button', { name: 'Register' })
    ).toHaveAttribute('href', '/en/register')
    await waitFor(() => {
      expect(
        within(dialog).getByRole('button', {
          name: 'Change language. Current language: English (EN)',
        })
      ).toBeInTheDocument()
    })
  })

  it('is available in the authentication layout used by login and register', () => {
    renderWithIntl(
      <AuthLayout>
        <div>Authentication content</div>
      </AuthLayout>
    )

    expect(
      screen.getByRole('button', {
        name: 'Change language. Current language: English (EN)',
      })
    ).toBeInTheDocument()
  })

  it.each(['admin', 'volunteer', 'donor'] as const)(
    'is visible in the shared %s dashboard layout',
    (role) => {
      mockUseDashboard.mockReturnValue({
        user: {
          id: 'user-1',
          name: 'Test User',
          email: 'user@example.com',
        },
        profile: {
          name: 'Test User',
          avatar: null,
          bloodGroup: 'A+',
          district: 'Dhaka',
          upazila: 'Savar',
          role,
          status: 'active',
        },
        role,
        isAuthenticated: true,
        isLoading: false,
        updateProfile: vi.fn(),
        handleLogout: vi.fn(),
      })

      renderWithIntl(
        <DashboardTopbar
          onToggleDesktopSidebar={vi.fn()}
          onOpenMobileSidebar={vi.fn()}
        />
      )

      expect(
        screen.getByRole('button', {
          name: 'Change language. Current language: English (EN)',
        })
      ).toBeInTheDocument()
      expect(screen.getByRole('banner')).toHaveClass(
        'overflow-x-hidden',
        'px-2',
        'sm:px-6'
      )
      expect(
        screen.getByRole('navigation', { name: 'Breadcrumb' })
      ).toHaveClass('hidden', 'sm:flex')
    }
  )
})
