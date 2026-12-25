import { Router } from 'express'

import { authenticate } from '../../middlewares/authenticate.js'
import {
  handleGetUnreadNotificationCount,
  handleListNotifications,
  handleMarkAllNotificationsAsRead,
  handleMarkNotificationAsRead,
} from './notification.controller.js'

export const notificationsRouter = Router()

notificationsRouter.get('/', authenticate, handleListNotifications)
notificationsRouter.get(
  '/unread-count',
  authenticate,
  handleGetUnreadNotificationCount
)
notificationsRouter.patch(
  '/read-all',
  authenticate,
  handleMarkAllNotificationsAsRead
)
notificationsRouter.patch(
  '/:id/read',
  authenticate,
  handleMarkNotificationAsRead
)
