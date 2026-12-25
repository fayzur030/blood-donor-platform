import { NextIntlClientProvider } from 'next-intl'
import type { ReactNode } from 'react'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import enMessages from '../../../../../messages/en.json'
import { AdminDashboardHome } from './admin-dashboard'
import { VolunteerDashboardHome } from './volunteer-dashboard'

function renderWithIntl(ui: ReactNode) {
  return render(
    <NextIntlClientProvider locale='en' messages={enMessages}>
      {ui}
    </NextIntlClientProvider>
  )
}

const { mockGetAdminStats, mockGetVolunteerDashboard, mockUseDashboard } =
  vi.hoisted(() => ({
    mockGetAdminStats: vi.fn(),
    mockGetVolunteerDashboard: vi.fn(),
    mockUseDashboard: vi.fn(),
  }))

vi.mock('../dashboard-context', () => ({
  useDashboard: mockUseDashboard,
}))

vi.mock('../dashboard-welcome', () => ({
  DashboardWelcome: () => <div>Dashboard welcome</div>,
}))

vi.mock('@/features/donations/components/request-work-queue', () => ({
  RequestWorkQueue: () => <div>Request work queue</div>,
}))

vi.mock('../../services/admin-dashboard', () => ({
  AdminDashboardApiError: class AdminDashboardApiError extends Error {},
  getAdminDashboardStats: mockGetAdminStats,
}))

vi.mock('../../services/volunteer-dashboard', () => ({
  VolunteerDashboardApiError: class VolunteerDashboardApiError extends Error {},
  getVolunteerDashboard: mockGetVolunteerDashboard,
}))

function setDashboardContext() {
  mockUseDashboard.mockReturnValue({
    user: { id: 'user-1', name: 'Rokto User', email: 'user@example.com' },
    profile: {
      avatar: null,
      bloodGroup: 'A+',
      district: 'Dhaka',
      upazila: 'Savar',
      role: 'admin',
      status: 'active',
    },
  })
}

describe('dashboard stat states', () => {
  beforeEach(() => {
    mockGetAdminStats.mockReset()
    mockGetVolunteerDashboard.mockReset()
    mockUseDashboard.mockReset()
    setDashboardContext()
  })

  afterEach(() => {
    cleanup()
  })

  it('shows loading skeletons for admin dashboard stats', () => {
    mockGetAdminStats.mockReturnValue(new Promise(() => {}))

    renderWithIntl(<AdminDashboardHome />)

    expect(
      screen.getByRole('status', { name: 'Loading total users' })
    ).toBeInTheDocument()
    expect(
      screen.getByRole('status', { name: 'Loading total funding' })
    ).toBeInTheDocument()
    expect(
      screen.getByRole('status', { name: 'Loading total donation requests' })
    ).toBeInTheDocument()
  })

  it('shows successful admin dashboard values', async () => {
    mockGetAdminStats.mockResolvedValue({
      totalUsers: 128,
      totalDonationRequests: 42,
      totalFunding: 4500,
      requestStatusDistribution: [],
      requestCreationByMonth: [],
    })

    renderWithIntl(<AdminDashboardHome />)

    expect(await screen.findByText('128')).toBeInTheDocument()
    expect(screen.getByText('৳4,500.00')).toBeInTheDocument()
    expect(screen.getByText('42')).toBeInTheDocument()
    expect(
      screen.queryByRole('status', { name: 'Loading total users' })
    ).not.toBeInTheDocument()
  })

  it('shows unavailable admin stats and an error state after a failed request', async () => {
    mockGetAdminStats.mockRejectedValue(new Error('Request failed'))

    renderWithIntl(<AdminDashboardHome />)

    expect(await screen.findAllByText('Unavailable')).toHaveLength(3)
    await waitFor(() => {
      expect(screen.getAllByRole('alert').length).toBeGreaterThan(0)
    })
    expect(
      await screen.findAllByText('Dashboard statistics could not be loaded.')
    ).not.toHaveLength(0)
  })

  it('shows loading skeletons for volunteer dashboard stats', () => {
    mockGetVolunteerDashboard.mockReturnValue(new Promise(() => {}))

    renderWithIntl(<VolunteerDashboardHome />)

    expect(
      screen.getByRole('status', { name: 'Loading community donors' })
    ).toBeInTheDocument()
    expect(
      screen.getByRole('status', { name: 'Loading total amount' })
    ).toBeInTheDocument()
    expect(
      screen.getByRole('status', { name: 'Loading total donation requests' })
    ).toBeInTheDocument()
  })

  it('shows successful volunteer dashboard values', async () => {
    mockGetVolunteerDashboard.mockResolvedValue({
      totalDonors: 85,
      totalFunding: 1250,
      totalDonationRequests: 16,
      requestStatusDistribution: [],
      requestCreationByMonth: [],
    })

    renderWithIntl(<VolunteerDashboardHome />)

    expect(await screen.findByText('85')).toBeInTheDocument()
    expect(screen.getByText('৳1,250.00')).toBeInTheDocument()
    expect(screen.getByText('16')).toBeInTheDocument()
    expect(
      screen.queryByRole('status', { name: 'Loading community donors' })
    ).not.toBeInTheDocument()
  })

  it('shows unavailable volunteer stats and an error state after a failed request', async () => {
    mockGetVolunteerDashboard.mockRejectedValue(new Error('Request failed'))

    renderWithIntl(<VolunteerDashboardHome />)

    expect(await screen.findAllByText('Unavailable')).toHaveLength(3)
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Could not load dashboard statistics'
    )
  })
})
