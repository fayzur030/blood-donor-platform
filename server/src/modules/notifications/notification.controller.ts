import type { Request, Response } from 'express'

import type { AuthenticatedUser } from '../../middlewares/authenticate.js'
import {
  getUnreadNotificationCount,
  listNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
  NotificationServiceError,
  type NotificationQuery,
} from './notification.service.js'

function getViewer(res: Response): AuthenticatedUser | null {
  const viewer = res.locals.authUser as AuthenticatedUser | undefined

  if (!viewer) {
    res.status(401).json({
      success: false,
      message: 'Authentication is required.',
    })
    return null
  }

  return viewer
}

function sendNotificationError(
  res: Response,
  error: unknown,
  fallbackMessage: string
) {
  if (error instanceof NotificationServiceError) {
    return res.status(error.statusCode).json({
      success: false,
      message: error.message,
      ...(error.fieldErrors ? { errors: error.fieldErrors } : {}),
    })
  }

  return res.status(500).json({
    success: false,
    message: fallbackMessage,
  })
}

export async function handleListNotifications(req: Request, res: Response) {
  try {
    const viewer = getViewer(res)
    if (!viewer) return
    const result = await listNotifications(viewer, req.query as NotificationQuery)

    return res.status(200).json({
      success: true,
      data: result,
    })
  } catch (error) {
    return sendNotificationError(
      res,
      error,
      'Notifications could not be loaded. Please try again.'
    )
  }
}

export async function handleGetUnreadNotificationCount(
  _req: Request,
  res: Response
) {
  try {
    const viewer = getViewer(res)
    if (!viewer) return
    const count = await getUnreadNotificationCount(viewer)

    return res.status(200).json({
      success: true,
      data: { count },
    })
  } catch (error) {
    return sendNotificationError(
      res,
      error,
      'Unread notification count could not be loaded. Please try again.'
    )
  }
}

export async function handleMarkNotificationAsRead(
  req: Request,
  res: Response
) {
  try {
    const viewer = getViewer(res)
    if (!viewer) return
    const notification = await markNotificationAsRead(
      viewer,
      req.params.id
    )

    return res.status(200).json({
      success: true,
      message: 'Notification marked as read.',
      data: { notification },
    })
  } catch (error) {
    return sendNotificationError(
      res,
      error,
      'Notification could not be updated. Please try again.'
    )
  }
}

export async function handleMarkAllNotificationsAsRead(
  _req: Request,
  res: Response
) {
  try {
    const viewer = getViewer(res)
    if (!viewer) return
    const updatedCount = await markAllNotificationsAsRead(viewer)

    return res.status(200).json({
      success: true,
      message: 'All notifications marked as read.',
      data: { updatedCount },
    })
  } catch (error) {
    return sendNotificationError(
      res,
      error,
      'Notifications could not be updated. Please try again.'
    )
  }
}
