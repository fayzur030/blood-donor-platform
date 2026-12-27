import { isValidObjectId } from 'mongoose'

import type { AuthenticatedUser } from '../../middlewares/authenticate.js'
import { parsePositiveIntegerValue } from '../../utils/pagination.js'
import type {
  DonationRequestDocument,
  DonorResponseStatus,
} from '../donations/donation.model.js'
import { Profile } from '../users/profile.model.js'
import {
  Notification,
  type NotificationDocument,
  type NotificationType,
} from './notification.model.js'

const DEFAULT_PAGE = 1
const DEFAULT_LIMIT = 10
const MAX_LIMIT = 50

export type NotificationQuery = {
  page?: unknown
  limit?: unknown
}

export class NotificationServiceError extends Error {
  constructor(
    message: string,
    readonly statusCode: number,
    readonly fieldErrors?: Record<string, string>
  ) {
    super(message)
    this.name = 'NotificationServiceError'
  }
}

function formatNotification(notification: NotificationDocument) {
  return {
    id: notification._id.toString(),
    type: notification.type,
    title: notification.title,
    message: notification.message,
    relatedDonationId: notification.relatedDonationId ?? null,
    params: notification.params ?? {},
    isRead: notification.isRead,
    createdAt: notification.createdAt?.toISOString() ?? null,
  }
}

function parsePositiveInteger(
  value: unknown,
  field: string,
  fallback: number,
  max?: number
): number {
  const result = parsePositiveIntegerValue(value, field, fallback, max)

  if (typeof result === 'string') {
    throw new NotificationServiceError(
      'Please correct the highlighted fields.',
      400,
      { [field]: result }
    )
  }

  return result
}

async function createNotificationOnce(input: {
  recipientId: string
  type: NotificationType
  title: string
  message: string
  relatedDonationId?: string
  dedupeKey: string
  params?: { donorName?: string; recipientName?: string }
}): Promise<void> {
  try {
    await Notification.findOneAndUpdate(
      {
        recipientId: input.recipientId,
        dedupeKey: input.dedupeKey,
      },
      {
        $setOnInsert: {
          recipientId: input.recipientId,
          type: input.type,
          title: input.title,
          message: input.message,
          relatedDonationId: input.relatedDonationId,
          dedupeKey: input.dedupeKey,
          params: input.params,
          isRead: false,
        },
      },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    )
  } catch (error) {
    const isDuplicate =
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      (error as { code?: number }).code === 11000

    if (!isDuplicate) throw error
  }
}

export async function createEmergencyResponseNotifications(
  request: DonationRequestDocument,
  donor: AuthenticatedUser,
  status: DonorResponseStatus
): Promise<void> {
  const relatedDonationId = request._id.toString()
  const params = {
    donorName: donor.name,
    recipientName: request.recipientName,
  }
  const ownerProfile = await Profile.findOne({
    authUserId: request.requesterAuthUserId,
  })

  if (ownerProfile?.status === 'active') {
    await createNotificationOnce({
      recipientId: request.requesterAuthUserId,
      type: status === 'accepted' ? 'emergency_accepted' : 'emergency_rejected',
      title:
        status === 'accepted'
          ? 'Emergency request accepted'
          : 'Emergency request declined',
      message:
        status === 'accepted'
          ? `${donor.name} accepted your emergency request for ${request.recipientName}.`
          : `${donor.name} declined your emergency request for ${request.recipientName}.`,
      relatedDonationId,
      dedupeKey: `response:${relatedDonationId}:${donor.authUserId}`,
      params,
    })
  }

  await createNotificationOnce({
    recipientId: donor.authUserId,
    type: 'response_confirmed',
    title: 'Your response was saved',
    message:
      status === 'accepted'
        ? `You accepted the emergency request for ${request.recipientName}.`
        : `You declined the emergency request for ${request.recipientName}.`,
    relatedDonationId,
    dedupeKey: `confirmation:${relatedDonationId}:${donor.authUserId}`,
    params,
  })
}

export async function createNormalResponseNotification(
  request: DonationRequestDocument,
  donor: AuthenticatedUser
): Promise<void> {
  const ownerProfile = await Profile.findOne({
    authUserId: request.requesterAuthUserId,
  })

  if (ownerProfile?.status !== 'active') return

  const relatedDonationId = request._id.toString()

  await createNotificationOnce({
    recipientId: request.requesterAuthUserId,
    type: 'normal_response',
    title: 'Donation response received',
    message: `${donor.name} confirmed interest in donating to your request for ${request.recipientName}.`,
    relatedDonationId,
    dedupeKey: `normal-response:${relatedDonationId}:${donor.authUserId}`,
    params: {
      donorName: donor.name,
      recipientName: request.recipientName,
    },
  })
}

export async function listNotifications(
  viewer: AuthenticatedUser,
  query: NotificationQuery
) {
  const page = parsePositiveInteger(query.page, 'page', DEFAULT_PAGE)
  const limit = parsePositiveInteger(query.limit, 'limit', DEFAULT_LIMIT, MAX_LIMIT)
  const filter = { recipientId: viewer.authUserId }
  const skip = (page - 1) * limit

  const [notifications, total] = await Promise.all([
    Notification.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit),
    Notification.countDocuments(filter),
  ])

  return {
    notifications: notifications.map(formatNotification),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  }
}

export async function getUnreadNotificationCount(
  viewer: AuthenticatedUser
): Promise<number> {
  return Notification.countDocuments({
    recipientId: viewer.authUserId,
    isRead: false,
  })
}

async function parseNotificationId(id: unknown): Promise<string> {
  if (typeof id !== 'string' || !isValidObjectId(id)) {
    throw new NotificationServiceError('Notification not found.', 404)
  }

  return id
}

export async function markNotificationAsRead(
  viewer: AuthenticatedUser,
  id: unknown
) {
  const notificationId = await parseNotificationId(id)
  const notification = await Notification.findOneAndUpdate(
    { _id: notificationId, recipientId: viewer.authUserId },
    { $set: { isRead: true } },
    { new: true, runValidators: true }
  )

  if (!notification) {
    throw new NotificationServiceError('Notification not found.', 404)
  }

  return formatNotification(notification)
}

export async function markAllNotificationsAsRead(
  viewer: AuthenticatedUser
): Promise<number> {
  const result = await Notification.updateMany(
    { recipientId: viewer.authUserId, isRead: false },
    { $set: { isRead: true } }
  )

  return result.modifiedCount
}
