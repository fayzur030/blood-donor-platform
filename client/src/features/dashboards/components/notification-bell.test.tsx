import { NextIntlClientProvider } from 'next-intl'
import type { ReactNode } from 'react'
import { act, cleanup, render, screen, waitFor } from '@testing-library/react'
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
  push: vi.fn(),
}))

vi.mock('@/i18n/navigation', () => ({
  useRouter: () => ({ push: mocks.push }),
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
  vi.useRealTimers()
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

  it('shows a normal response notification and opens its request', async () => {
    mocks.getNotifications.mockResolvedValue({
      notifications: [
        {
          id: 'notification-normal',
          type: 'normal_response',
          title: 'Donation response received',
          message: 'A donor confirmed interest.',
          relatedDonationId: 'request-normal-1',
          params: { donorName: 'Helpful Donor', recipientName: 'Patient Two' },
          isRead: false,
          createdAt: '2026-12-25T10:00:00.000Z',
        },
      ],
      pagination: { page: 1, limit: 10, total: 1, totalPages: 1 },
    })
    const user = userEvent.setup()
    renderWithIntl(<NotificationBell />)

    await user.click(
      await screen.findByRole('button', {
        name: '2 unread notifications',
      }),
    )

    const notification = await screen.findByText('Donation response received')
    expect(
      screen.getByText(
        'Helpful Donor confirmed interest in donating to your request for Patient Two.',
      ),
    ).toBeInTheDocument()

    await user.click(notification)

    await waitFor(() => {
      expect(mocks.markNotificationAsRead).toHaveBeenCalledWith(
        'notification-normal',
      )
    })
    expect(mocks.push).toHaveBeenCalledWith(
      '/donation-requests/request-normal-1',
    )
  })

  it('opens emergency requests for emergency notifications', async () => {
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
      expect(mocks.push).toHaveBeenCalledWith('/emergency-requests/request-1')
    })
    expect(mocks.markNotificationAsRead).toHaveBeenCalledWith('notification-1')
  })

  it('renders confirmed response notifications and opens the emergency request', async () => {
    mocks.getNotifications.mockResolvedValue({
      notifications: [
        {
          id: 'notification-confirmed',
          type: 'response_confirmed',
          title: 'Your response was saved',
          message: 'Your response was saved.',
          relatedDonationId: 'request-emergency-2',
          params: { donorName: 'Helpful Donor', recipientName: 'Patient One' },
          isRead: true,
          createdAt: '2026-12-25T10:00:00.000Z',
        },
      ],
      pagination: { page: 1, limit: 10, total: 1, totalPages: 1 },
    })
    const user = userEvent.setup()
    renderWithIntl(<NotificationBell />)

    await user.click(
      await screen.findByRole('button', {
        name: '2 unread notifications',
      }),
    )

    expect(
      await screen.findByText('Your response was saved for Patient One.'),
    ).toBeInTheDocument()

    await user.click(screen.getByText('Your response was saved'))

    expect(mocks.push).toHaveBeenCalledWith(
      '/emergency-requests/request-emergency-2',
    )
    expect(mocks.markNotificationAsRead).not.toHaveBeenCalled()
  })

  it('renders normal response notifications in Bengali', async () => {
    mocks.getNotifications.mockResolvedValue({
      notifications: [
        {
          id: 'notification-normal-bn',
          type: 'normal_response',
          title: 'Donation response received',
          message: 'A donor confirmed interest.',
          relatedDonationId: 'request-normal-bn',
          params: { donorName: 'সহায়ক দাতা', recipientName: 'রোগী দুই' },
          isRead: false,
          createdAt: '2026-12-25T10:00:00.000Z',
        },
      ],
      pagination: { page: 1, limit: 10, total: 1, totalPages: 1 },
    })
    const user = userEvent.setup()
    renderWithIntl(<NotificationBell />, 'bn')

    await user.click(
      await screen.findByRole('button', {
        name: '2টি অপঠিত বিজ্ঞপ্তি',
      }),
    )

    expect(
      await screen.findByText('রক্তদানের সাড়া পাওয়া গেছে'),
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        'সহায়ক দাতা রোগী দুই-এর জন্য আপনার রক্তদানের অনুরোধে আগ্রহ নিশ্চিত করেছেন।',
      ),
    ).toBeInTheDocument()
  })

  it('shows a loading state while notifications are pending', async () => {
    mocks.getNotifications.mockReturnValue(new Promise(() => {}))
    const user = userEvent.setup()
    renderWithIntl(<NotificationBell />)

    await user.click(
      await screen.findByRole('button', {
        name: '2 unread notifications',
      }),
    )

    expect(await screen.findByText('Loading notifications…')).toBeInTheDocument()
  })

  it('shows an empty state when there are no notifications', async () => {
    mocks.getUnreadNotificationCount.mockResolvedValue(0)
    mocks.getNotifications.mockResolvedValue({
      notifications: [],
      pagination: { page: 1, limit: 10, total: 0, totalPages: 1 },
    })
    const user = userEvent.setup()
    renderWithIntl(<NotificationBell />)

    await user.click(
      await screen.findByRole('button', { name: 'Notifications' }),
    )

    expect(await screen.findByText("You're all caught up")).toBeInTheDocument()
  })

  it('shows an error state and retries loading notifications', async () => {
    mocks.getNotifications
      .mockRejectedValueOnce(new Error('network'))
      .mockResolvedValueOnce({
        notifications,
        pagination: { page: 1, limit: 10, total: 1, totalPages: 1 },
      })
    const user = userEvent.setup()
    renderWithIntl(<NotificationBell />)

    await user.click(
      await screen.findByRole('button', {
        name: '2 unread notifications',
      }),
    )

    expect(
      await screen.findByText('Notifications could not be loaded.'),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Try again' }))

    expect(
      await screen.findByText('Emergency request accepted'),
    ).toBeInTheDocument()
    expect(mocks.getNotifications).toHaveBeenCalledTimes(2)
  })

  it('refetches the unread count every 30 seconds and stops on unmount', async () => {
    vi.useFakeTimers()
    const { unmount } = renderWithIntl(<NotificationBell />)

    await act(async () => {
      await Promise.resolve()
    })
    expect(mocks.getUnreadNotificationCount).toHaveBeenCalledTimes(1)

    await act(async () => {
      await vi.advanceTimersByTimeAsync(30_000)
    })
    expect(mocks.getUnreadNotificationCount).toHaveBeenCalledTimes(2)

    unmount()

    await act(async () => {
      await vi.advanceTimersByTimeAsync(60_000)
    })
    expect(mocks.getUnreadNotificationCount).toHaveBeenCalledTimes(2)
  })

  it('refetches the unread count when the tab becomes visible or focused', async () => {
    mocks.getUnreadNotificationCount
      .mockResolvedValueOnce(2)
      .mockResolvedValueOnce(3)
      .mockResolvedValueOnce(4)
    const { unmount } = renderWithIntl(<NotificationBell />)

    expect(
      await screen.findByRole('button', {
        name: '2 unread notifications',
      }),
    ).toBeInTheDocument()

    act(() => {
      window.dispatchEvent(new Event('focus'))
    })
    expect(
      await screen.findByRole('button', {
        name: '3 unread notifications',
      }),
    ).toBeInTheDocument()

    act(() => {
      document.dispatchEvent(new Event('visibilitychange'))
    })
    expect(
      await screen.findByRole('button', {
        name: '4 unread notifications',
      }),
    ).toBeInTheDocument()

    unmount()
    act(() => {
      window.dispatchEvent(new Event('focus'))
      document.dispatchEvent(new Event('visibilitychange'))
    })
    expect(mocks.getUnreadNotificationCount).toHaveBeenCalledTimes(3)
  })

  it('skips duplicate unread count requests while one is in flight', async () => {
    let resolveCount: ((count: number) => void) | undefined
    mocks.getUnreadNotificationCount.mockImplementationOnce(
      () =>
        new Promise<number>((resolve) => {
          resolveCount = resolve
        }),
    )
    renderWithIntl(<NotificationBell />)

    await waitFor(() => {
      expect(mocks.getUnreadNotificationCount).toHaveBeenCalledTimes(1)
    })

    act(() => {
      window.dispatchEvent(new Event('focus'))
      document.dispatchEvent(new Event('visibilitychange'))
    })
    expect(mocks.getUnreadNotificationCount).toHaveBeenCalledTimes(1)

    await act(async () => {
      resolveCount?.(4)
      await Promise.resolve()
    })
    expect(
      await screen.findByRole('button', {
        name: '4 unread notifications',
      }),
    ).toBeInTheDocument()
  })
})
