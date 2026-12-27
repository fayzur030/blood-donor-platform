import type { Pagination } from '@/types/api'

export type NotificationType =
  | 'emergency_accepted'
  | 'emergency_rejected'
  | 'normal_response'
  | 'response_confirmed'

export interface NotificationParams {
  donorName?: string
  recipientName?: string
}

export interface NotificationRecord {
  id: string
  type: NotificationType
  title: string
  message: string
  relatedDonationId: string | null
  params: NotificationParams
  isRead: boolean
  createdAt: string | null
}

export interface NotificationsResponse {
  notifications: NotificationRecord[]
  pagination: Pagination
}
