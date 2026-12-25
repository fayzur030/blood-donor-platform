import { NextIntlClientProvider } from 'next-intl'
import type { ReactNode } from 'react'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import enMessages from '../../../../messages/en.json'
import bnMessages from '../../../../messages/bn.json'
import { NotificationBell } from './notification-bell'

const mocks = vi.hoisted(() => ({
  getNotifications: vi.fn(),
  getUnreadNotificationCount: vi.fn(),
  markAllNotificationsAsRead: vi.fn(),
  markNotificationAsRead: vi.fn(),
}))

vi.mock('@/features/dashboards/services/notifications', () => ({
  getNotifications: mocks.getNotifications,
  getUnreadNotificationCount: mocks.getUnreadNotificationCount,
  markAllNotificationsAsRead: mocks.markAllNotificationsAsRead,
  markNotificationAsRead: mocks.markNotificationAsRead,
  NotificationApiError: class NotificationApiError extends Error {
    constructor(
      message: string,
      readonly statusCode: number,
    ) {
      super(message)
    }
  },
}))

function renderWithIntl(ui: ReactNode, locale: 'en' | 'bn' = 'en') {
  return render(
    <NextIntlClientProvider
      locale={locale}
      messages={locale === 'en' ? enMessages : bnMessages}
    >
      {ui}
    </NextIntlClientProvider>,
  )
}

const notifications = [
  {
    id: 'notification-1',
    type: 'emergency_accepted' as const,
    title: 'Emergency request accepted',
    message: 'A donor accepted the emergency request.',
    relatedDonationId: 'request-1',
    params: { donorName: 'Helpful Donor', recipientName: 'Patient One' },
    isRead: false,
    createdAt: '2026-12-25T10:00:00.000Z',
  },
]

beforeEach(() => {
  mocks.getUnreadNotificationCount.mockResolvedValue(2)
  mocks.getNotifications.mockResolvedValue({
    notifications,
    pagination: { page: 1, limit: 10, total: 1, totalPages: 1 },
  })
  mocks.markNotificationAsRead.mockResolvedValue({
    ...notifications[0],
    isRead: true,
  })
  mocks.markAllNotificationsAsRead.mockResolvedValue(2)
  vi.stubGlobal(
    'matchMedia',
    vi.fn().mockReturnValue({
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }),
  )
})

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
  vi.unstubAllGlobals()
})

describe('NotificationBell', () => {
  it('shows the unread count and notification list', async () => {
    const user = userEvent.setup()
    renderWithIntl(<NotificationBell />)

    await user.click(
      await screen.findByRole('button', {
        name: '2 unread notifications',
      }),
    )

    expect(
      await screen.findByText('Emergency request accepted'),
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        'Helpful Donor accepted your emergency request for Patient One.',
      ),
    ).toBeInTheDocument()
  })

  it('marks one notification as read', async () => {
    const user = userEvent.setup()
    renderWithIntl(<NotificationBell />)

    await user.click(
      await screen.findByRole('button', {
        name: '2 unread notifications',
      }),
    )
    await user.click(
      await screen.findByText('Emergency request accepted'),
    )

    await waitFor(() => {
      expect(mocks.markNotificationAsRead).toHaveBeenCalledWith(
        'notification-1',
      )
    })
  })

  it('marks all notifications as read', async () => {
    const user = userEvent.setup()
    renderWithIntl(<NotificationBell />)

    await user.click(
      await screen.findByRole('button', {
        name: '2 unread notifications',
      }),
    )
    await user.click(
      await screen.findByRole('button', { name: 'Mark all as read' }),
    )

    await waitFor(() => {
      expect(mocks.markAllNotificationsAsRead).toHaveBeenCalledOnce()
    })
    expect(
      await screen.findByRole('button', { name: 'Notifications' }),
    ).toBeInTheDocument()
  })

  it('refreshes the unread count when the bell opens', async () => {
    mocks.getUnreadNotificationCount
      .mockResolvedValueOnce(2)
      .mockResolvedValueOnce(5)
    const user = userEvent.setup()
    renderWithIntl(<NotificationBell />)

    await user.click(
      await screen.findByRole('button', {
        name: '2 unread notifications',
      }),
    )

    expect(
      await screen.findByRole('button', {
        name: '5 unread notifications',
      }),
    ).toBeInTheDocument()
  })

  it('renders Bengali notification content', async () => {
    const user = userEvent.setup()
    renderWithIntl(<NotificationBell />, 'bn')

    await user.click(
      await screen.findByRole('button', {
        name: '2টি অপঠিত বিজ্ঞপ্তি',
      }),
    )

    expect(
      await screen.findByText('জরুরি অনুরোধ গ্রহণ করা হয়েছে'),
    ).toBeInTheDocument()
  })
})
