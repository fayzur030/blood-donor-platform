import { beforeEach, describe, expect, it, vi } from 'vitest'

import {
  getNotifications,
  getUnreadNotificationCount,
  markAllNotificationsAsRead,
  markNotificationAsRead,
  NotificationApiError,
} from './notifications'

const mocks = vi.hoisted(() => ({
  requestJson: vi.fn(),
}))

vi.mock('@/lib/api-request', () => ({
  requestJson: mocks.requestJson,
}))

describe('notification API service', () => {
  beforeEach(() => {
    mocks.requestJson.mockReset()
  })

  it('loads paginated notifications', async () => {
    const response = {
      notifications: [],
      pagination: { page: 2, limit: 10, total: 0, totalPages: 1 },
    }
    mocks.requestJson.mockResolvedValue(response)

    await expect(getNotifications({ page: 2, limit: 10 })).resolves.toEqual(
      response,
    )
    expect(mocks.requestJson).toHaveBeenCalledWith(
      expect.stringContaining('/notifications?page=2&limit=10'),
      {
        method: 'GET',
        credentials: 'include',
        signal: undefined,
      },
      'Notifications could not be loaded.',
      NotificationApiError,
      true,
      true,
    )
  })

  it('loads the unread count', async () => {
    mocks.requestJson.mockResolvedValue({ count: 4 })

    await expect(getUnreadNotificationCount()).resolves.toBe(4)
    expect(mocks.requestJson).toHaveBeenCalledWith(
      expect.stringContaining('/notifications/unread-count'),
      {
        method: 'GET',
        credentials: 'include',
        signal: undefined,
      },
      'Unread notification count could not be loaded.',
      NotificationApiError,
      true,
      true,
    )
  })

  it('marks one notification as read', async () => {
    const notification = {
      id: 'notification-1',
      type: 'response_confirmed',
      title: 'Response saved',
      message: 'Your response was saved.',
      relatedDonationId: 'request-1',
      params: {},
      isRead: true,
      createdAt: '2026-12-25T10:00:00.000Z',
    }
    mocks.requestJson.mockResolvedValue({ notification })

    await expect(markNotificationAsRead('notification-1')).resolves.toEqual(
      notification,
    )
    expect(mocks.requestJson).toHaveBeenCalledWith(
      expect.stringContaining('/notifications/notification-1/read'),
      {
        method: 'PATCH',
        credentials: 'include',
      },
      'Notification could not be marked as read.',
      NotificationApiError,
      true,
      true,
    )
  })

  it('marks all notifications as read', async () => {
    mocks.requestJson.mockResolvedValue({ updatedCount: 3 })

    await expect(markAllNotificationsAsRead()).resolves.toBe(3)
    expect(mocks.requestJson).toHaveBeenCalledWith(
      expect.stringContaining('/notifications/read-all'),
      {
        method: 'PATCH',
        credentials: 'include',
      },
      'Notifications could not be marked as read.',
      NotificationApiError,
      true,
      true,
    )
  })
})
