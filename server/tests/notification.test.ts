import assert from 'node:assert/strict'
import { afterEach, test, mock } from 'node:test'
import type { Response } from 'express'

import { Profile } from '../src/modules/users/profile.model.js'
import { Notification } from '../src/modules/notifications/notification.model.js'
import {
  createEmergencyResponseNotifications,
  getUnreadNotificationCount,
  listNotifications,
  NotificationServiceError,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from '../src/modules/notifications/notification.service.js'
import { handleListNotifications } from '../src/modules/notifications/notification.controller.js'

const notificationId = '507f1f77bcf86cd799439011'
const ownerId = '507f1f77bcf86cd799439022'
const donorId = '507f1f77bcf86cd799439023'
const donor = {
  authUserId: donorId,
  name: 'Helpful Donor',
  email: 'donor@example.com',
}
const request = {
  _id: { toString: () => '507f1f77bcf86cd799439099' },
  requesterAuthUserId: ownerId,
  recipientName: 'Patient One',
}

function makeRes() {
  const res = {
    statusCode: 0,
    body: undefined as unknown,
    locals: {} as Record<string, unknown>,
    status(code: number) {
      res.statusCode = code
      return res
    },
    json(body: unknown) {
      res.body = body
      return res
    },
  }
  return res
}

afterEach(() => {
  mock.restoreAll()
})

test('accepted emergency response creates owner and donor notifications', async () => {
  mock.method(Profile, 'findOne', (async () => ({
    status: 'active',
  })) as unknown as typeof Profile.findOne)

  const calls: Array<Record<string, unknown>> = []
  mock.method(Notification, 'findOneAndUpdate', (async (
    filter: Record<string, unknown>,
    update: Record<string, unknown>
  ) => {
    calls.push({ filter, update })
    return {}
  }) as unknown as typeof Notification.findOneAndUpdate)

  await createEmergencyResponseNotifications(
    request as never,
    donor,
    'accepted'
  )

  assert.equal(calls.length, 2)
  assert.deepEqual(
    calls.map((call) => call.filter?.recipientId),
    [ownerId, donorId]
  )
  assert.equal(
    (calls[0].update?.$setOnInsert as Record<string, unknown>)?.type,
    'emergency_accepted'
  )
  assert.equal(
    (calls[1].update?.$setOnInsert as Record<string, unknown>)?.type,
    'response_confirmed'
  )
})

test('rejected emergency response creates a declined notification', async () => {
  mock.method(Profile, 'findOne', (async () => ({
    status: 'active',
  })) as unknown as typeof Profile.findOne)

  const calls: Array<Record<string, unknown>> = []
  mock.method(Notification, 'findOneAndUpdate', (async (
    filter: Record<string, unknown>,
    update: Record<string, unknown>
  ) => {
    calls.push({ filter, update })
    return {}
  }) as unknown as typeof Notification.findOneAndUpdate)

  await createEmergencyResponseNotifications(
    request as never,
    donor,
    'rejected'
  )

  assert.equal(
    (calls[0].update?.$setOnInsert as Record<string, unknown>)?.type,
    'emergency_rejected'
  )
})

test('inactive owners do not receive notifications', async () => {
  mock.method(Profile, 'findOne', (async () => ({
    status: 'blocked',
  })) as unknown as typeof Profile.findOne)

  const calls: Array<Record<string, unknown>> = []
  mock.method(Notification, 'findOneAndUpdate', (async (
    filter: Record<string, unknown>
  ) => {
    calls.push({ filter })
    return {}
  }) as unknown as typeof Notification.findOneAndUpdate)

  await createEmergencyResponseNotifications(
    request as never,
    donor,
    'accepted'
  )

  assert.equal(calls.length, 1)
  assert.equal(calls[0].filter?.recipientId, donorId)
})

test('duplicate notification creation is ignored', async () => {
  mock.method(Profile, 'findOne', (async () => ({
    status: 'active',
  })) as unknown as typeof Profile.findOne)
  mock.method(Notification, 'findOneAndUpdate', (async () => {
    throw Object.assign(new Error('duplicate'), { code: 11000 })
  }) as unknown as typeof Notification.findOneAndUpdate)

  await assert.doesNotReject(() =>
    createEmergencyResponseNotifications(request as never, donor, 'accepted')
  )
})

test('notification listing is scoped, paginated, and safe', async () => {
  let capturedFilter: Record<string, unknown> | undefined
  mock.method(Notification, 'find', ((filter: Record<string, unknown>) => {
    capturedFilter = filter
    const query = {
      sort: () => query,
      skip: () => query,
      limit: async () => [
        {
          _id: { toString: () => notificationId },
          type: 'emergency_accepted',
          title: 'Accepted',
          message: 'A donor accepted.',
          relatedDonationId: 'request-1',
          params: { donorName: 'Donor' },
          isRead: false,
          createdAt: new Date('2026-12-25T10:00:00.000Z'),
          recipientId: donorId,
          email: 'private@example.com',
        },
      ],
    }
    return query
  }) as unknown as typeof Notification.find)
  mock.method(
    Notification,
    'countDocuments',
    (async () => 1) as unknown as typeof Notification.countDocuments
  )

  const result = await listNotifications(donor, { page: '1', limit: '5' })

  assert.deepEqual(capturedFilter, { recipientId: donorId })
  assert.equal(result.pagination.limit, 5)
  assert.equal(result.notifications.length, 1)
  assert.equal(result.notifications[0].email, undefined)
})

test('unread count only counts the current user', async () => {
  let capturedFilter: Record<string, unknown> | undefined
  mock.method(Notification, 'countDocuments', (async (
    filter: Record<string, unknown>
  ) => {
    capturedFilter = filter
    return 3
  }) as unknown as typeof Notification.countDocuments)

  const count = await getUnreadNotificationCount(donor)

  assert.equal(count, 3)
  assert.deepEqual(capturedFilter, { recipientId: donorId, isRead: false })
})

test('marking one read uses owner filter and rejects invalid ids', async () => {
  let capturedFilter: Record<string, unknown> | undefined
  mock.method(Notification, 'findOneAndUpdate', (async (
    filter: Record<string, unknown>
  ) => {
    capturedFilter = filter
    return { _id: { toString: () => notificationId }, isRead: true }
  }) as unknown as typeof Notification.findOneAndUpdate)

  await markNotificationAsRead(donor, notificationId)
  assert.deepEqual(capturedFilter, {
    _id: notificationId,
    recipientId: donorId,
  })

  await assert.rejects(
    () => markNotificationAsRead(donor, 'invalid-id'),
    (error: unknown) => {
      assert.ok(error instanceof NotificationServiceError)
      assert.equal(error.statusCode, 404)
      return true
    }
  )
})

test('marking a missing notification returns not found', async () => {
  mock.method(Notification, 'findOneAndUpdate', (async () => null) as unknown as typeof Notification.findOneAndUpdate)

  await assert.rejects(
    () => markNotificationAsRead(donor, notificationId),
    (error: unknown) => {
      assert.ok(error instanceof NotificationServiceError)
      assert.equal(error.statusCode, 404)
      return true
    }
  )
})

test('mark all read only updates current user notifications', async () => {
  let capturedFilter: Record<string, unknown> | undefined
  mock.method(Notification, 'updateMany', (async (
    filter: Record<string, unknown>
  ) => {
    capturedFilter = filter
    return { modifiedCount: 4 }
  }) as unknown as typeof Notification.updateMany)

  const count = await markAllNotificationsAsRead(donor)

  assert.equal(count, 4)
  assert.deepEqual(capturedFilter, { recipientId: donorId, isRead: false })
})

test('notification controller rejects unauthenticated requests', async () => {
  const res = makeRes()

  await handleListNotifications({ query: {} } as never, res as unknown as Response)

  assert.equal(res.statusCode, 401)
})
