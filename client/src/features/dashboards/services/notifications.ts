import { API_BASE_URL } from '@/config/env'
import { requestJson } from '@/lib/api-request'
import type {
  NotificationRecord,
  NotificationsResponse,
} from '@/types/notification'

const NOTIFICATIONS_API_URL = `${API_BASE_URL}/notifications`

export class NotificationApiError extends Error {
  constructor(
    message: string,
    readonly statusCode: number,
    readonly fieldErrors?: Record<string, string>,
  ) {
    super(message)
    this.name = 'NotificationApiError'
  }
}

export async function getNotifications(
  params: { page?: number; limit?: number } = {},
  signal?: AbortSignal,
): Promise<NotificationsResponse> {
  const searchParams = new URLSearchParams()

  if (params.page) searchParams.set('page', String(params.page))
  if (params.limit) searchParams.set('limit', String(params.limit))

  const query = searchParams.toString()
  return requestJson<NotificationsResponse>(
    `${NOTIFICATIONS_API_URL}${query ? `?${query}` : ''}`,
    {
      method: 'GET',
      credentials: 'include',
      signal,
    },
    'Notifications could not be loaded.',
    NotificationApiError,
    true,
    true,
  )
}

export async function getUnreadNotificationCount(
  signal?: AbortSignal,
): Promise<number> {
  const data = await requestJson<{ count: number }>(
    `${NOTIFICATIONS_API_URL}/unread-count`,
    {
      method: 'GET',
      credentials: 'include',
      signal,
    },
    'Unread notification count could not be loaded.',
    NotificationApiError,
    true,
    true,
  )

  return data.count
}

export async function markNotificationAsRead(
  notificationId: string,
): Promise<NotificationRecord> {
  const data = await requestJson<{ notification: NotificationRecord }>(
    `${NOTIFICATIONS_API_URL}/${encodeURIComponent(notificationId)}/read`,
    {
      method: 'PATCH',
      credentials: 'include',
    },
    'Notification could not be marked as read.',
    NotificationApiError,
    true,
    true,
  )

  return data.notification
}

export async function markAllNotificationsAsRead(): Promise<number> {
  const data = await requestJson<{ updatedCount: number }>(
    `${NOTIFICATIONS_API_URL}/read-all`,
    {
      method: 'PATCH',
      credentials: 'include',
    },
    'Notifications could not be marked as read.',
    NotificationApiError,
    true,
    true,
  )

  return data.updatedCount
}
