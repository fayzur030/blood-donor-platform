import assert from 'node:assert/strict'
import { afterEach, test, mock } from 'node:test'
import type { Response } from 'express'

import { Profile } from '../src/modules/users/profile.model.js'
import { DonationRequest } from '../src/modules/donations/donation.model.js'
import { Notification } from '../src/modules/notifications/notification.model.js'
import {
  createEmergencyResponseNotifications,
  createNormalResponseNotification,
  getUnreadNotificationCount,
  listNotifications,
  NotificationServiceError,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from '../src/modules/notifications/notification.service.js'
import { handleListNotifications } from '../src/modules/notifications/notification.controller.js'
import {
  handleConfirmDonationInterest,
  handleSubmitEmergencyDonorResponse,
} from '../src/modules/donations/donation.controller.js'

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

test('emergency response handler notifies the owner after a saved response', async () => {
  const requestId = request._id.toString()
  const respondedAt = new Date('2026-12-25T10:00:00.000Z')
  const baseRequest = {
    _id: request._id,
    requesterAuthUserId: ownerId,
    recipientName: 'Patient One',
    bloodGroup: 'A+',
    requestType: 'emergency',
    status: 'pending',
    expiresAt: new Date(Date.now() + 60 * 60 * 1000),
    donorResponses: [],
  }
  const updatedRequest = {
    ...baseRequest,
    status: 'inprogress',
    donorAuthUserId: donorId,
    donorName: donor.name,
    donorEmail: donor.email,
    donorResponses: [
      {
        donorId,
        status: 'accepted',
        respondedAt,
      },
    ],
  }

  mock.method(Profile, 'findOne', (async (
    filter: Record<string, unknown>
  ) => {
    if (filter.authUserId === ownerId) return { status: 'active' }
    return { role: 'donor', status: 'active', bloodGroup: 'A+' }
  }) as unknown as typeof Profile.findOne)
  mock.method(DonationRequest, 'findById', (async () => baseRequest) as unknown as typeof DonationRequest.findById)

  let responseUpdateFilter: Record<string, unknown> | undefined
  mock.method(DonationRequest, 'findOneAndUpdate', (async (
    filter: Record<string, unknown>
  ) => {
    responseUpdateFilter = filter
    return updatedRequest
  }) as unknown as typeof DonationRequest.findOneAndUpdate)

  const calls: Array<{
    filter: Record<string, unknown>
    update: Record<string, unknown>
  }> = []
  mock.method(Notification, 'findOneAndUpdate', (async (
    filter: Record<string, unknown>,
    update: Record<string, unknown>
  ) => {
    calls.push({ filter, update })
    return {}
  }) as unknown as typeof Notification.findOneAndUpdate)

  const res = makeRes()
  res.locals.authUser = donor
  await handleSubmitEmergencyDonorResponse(
    {
      params: { donationId: requestId },
      body: { status: 'accepted' },
    } as never,
    res as unknown as Response
  )

  assert.equal(res.statusCode, 201)
  assert.equal(
    (res.body as { data: { response: { status: string } } }).data.response
      .status,
    'accepted'
  )
  assert.equal(responseUpdateFilter?.requestType, 'emergency')
  assert.equal(responseUpdateFilter?.status, 'pending')
  assert.equal(calls.length, 2)

  const ownerInsert = calls[0].update.$setOnInsert as Record<string, unknown>
  assert.equal(calls[0].filter.recipientId, ownerId)
  assert.equal(
    calls[0].filter.dedupeKey,
    `response:${requestId}:${donorId}`
  )
  assert.equal(ownerInsert.type, 'emergency_accepted')
  assert.equal(ownerInsert.relatedDonationId, requestId)
  assert.match(String(ownerInsert.message), /Helpful Donor/)
  assert.match(String(ownerInsert.message), /Patient One/)

  const donorInsert = calls[1].update.$setOnInsert as Record<string, unknown>
  assert.equal(calls[1].filter.recipientId, donorId)
  assert.equal(
    calls[1].filter.dedupeKey,
    `confirmation:${requestId}:${donorId}`
  )
  assert.equal(donorInsert.type, 'response_confirmed')
})

test('failed emergency response does not notify the request owner', async () => {
  const requestId = request._id.toString()
  mock.method(Profile, 'findOne', (async () => ({
    role: 'donor',
    status: 'active',
    bloodGroup: 'A+',
  })) as unknown as typeof Profile.findOne)
  mock.method(DonationRequest, 'findById', (async () => ({
    _id: request._id,
    requesterAuthUserId: ownerId,
    recipientName: 'Patient One',
    bloodGroup: 'A+',
    requestType: 'emergency',
    status: 'pending',
    expiresAt: new Date(Date.now() + 60 * 60 * 1000),
  })) as unknown as typeof DonationRequest.findById)
  mock.method(DonationRequest, 'findOneAndUpdate', (async () => null) as unknown as typeof DonationRequest.findOneAndUpdate)

  let notificationCreated = false
  mock.method(Notification, 'findOneAndUpdate', (async () => {
    notificationCreated = true
    return {}
  }) as unknown as typeof Notification.findOneAndUpdate)

  const res = makeRes()
  res.locals.authUser = donor
  await handleSubmitEmergencyDonorResponse(
    {
      params: { donationId: requestId },
      body: { status: 'accepted' },
    } as never,
    res as unknown as Response
  )

  assert.equal(res.statusCode, 400)
  assert.equal(notificationCreated, false)
})

test('normal response notifies the active request owner with a dedupe key', async () => {
  mock.method(Profile, 'findOne', (async () => ({
    status: 'active',
  })) as unknown as typeof Profile.findOne)

  const calls: Array<{
    filter: Record<string, unknown>
    update: Record<string, unknown>
  }> = []
  mock.method(Notification, 'findOneAndUpdate', (async (
    filter: Record<string, unknown>,
    update: Record<string, unknown>
  ) => {
    calls.push({ filter, update })
    return {}
  }) as unknown as typeof Notification.findOneAndUpdate)

  await createNormalResponseNotification(request as never, donor)

  assert.equal(calls.length, 1)
  assert.deepEqual(calls[0].filter, {
    recipientId: ownerId,
    dedupeKey: `normal-response:${request._id.toString()}:${donorId}`,
  })
  const inserted = calls[0].update.$setOnInsert as Record<string, unknown>
  assert.equal(inserted.type, 'normal_response')
  assert.equal(inserted.recipientId, ownerId)
  assert.equal(inserted.relatedDonationId, request._id.toString())
  assert.match(String(inserted.message), /Helpful Donor/)
  assert.match(String(inserted.message), /Patient One/)
  assert.deepEqual(inserted.params, {
    donorName: donor.name,
    recipientName: 'Patient One',
  })
})

test('normal response skips notifications for inactive request owners', async () => {
  mock.method(Profile, 'findOne', (async () => ({
    status: 'blocked',
  })) as unknown as typeof Profile.findOne)

  let notificationQueried = false
  mock.method(Notification, 'findOneAndUpdate', (async () => {
    notificationQueried = true
    return {}
  }) as unknown as typeof Notification.findOneAndUpdate)

  await createNormalResponseNotification(request as never, donor)

  assert.equal(notificationQueried, false)
})

test('duplicate normal response notification is ignored', async () => {
  mock.method(Profile, 'findOne', (async () => ({
    status: 'active',
  })) as unknown as typeof Profile.findOne)
  mock.method(Notification, 'findOneAndUpdate', (async () => {
    throw Object.assign(new Error('duplicate'), { code: 11000 })
  }) as unknown as typeof Notification.findOneAndUpdate)

  await assert.doesNotReject(() =>
    createNormalResponseNotification(request as never, donor)
  )
})

test('normal confirmation handler notifies the owner and keeps the response', async () => {
  const requestId = request._id.toString()
  const updatedRequest = {
    _id: request._id,
    requesterAuthUserId: ownerId,
    requesterName: 'Request Owner',
    requesterEmail: 'owner@example.com',
    recipientName: 'Patient One',
    bloodGroup: 'A+',
    district: 'Dhaka',
    upazila: 'Savar',
    hospitalName: 'Community Hospital',
    fullAddress: '1 Main Street',
    donationDate: new Date('2026-12-25T00:00:00.000Z'),
    donationTime: '10:00',
    requestMessage: 'Urgent request',
    requestType: 'normal',
    urgencyLevel: 'normal',
    status: 'inprogress',
    donorAuthUserId: donorId,
    donorName: donor.name,
    donorEmail: donor.email,
  }

  mock.method(Profile, 'findOne', (async (
    filter: Record<string, unknown>
  ) => {
    if (filter.authUserId === donorId) {
      return { role: 'donor', status: 'active' }
    }
    return { status: 'active' }
  }) as unknown as typeof Profile.findOne)
  mock.method(DonationRequest, 'findById', (async () => ({
    requesterAuthUserId: ownerId,
    recipientName: 'Patient One',
    status: 'pending',
    requestType: 'normal',
    expiresAt: new Date(Date.now() + 60 * 60 * 1000),
  })) as unknown as typeof DonationRequest.findById)
  mock.method(DonationRequest, 'findOneAndUpdate', (async () => updatedRequest) as unknown as typeof DonationRequest.findOneAndUpdate)

  const calls: Array<{
    filter: Record<string, unknown>
    update: Record<string, unknown>
  }> = []
  mock.method(Notification, 'findOneAndUpdate', (async (
    filter: Record<string, unknown>,
    update: Record<string, unknown>
  ) => {
    calls.push({ filter, update })
    return {}
  }) as unknown as typeof Notification.findOneAndUpdate)

  const res = makeRes()
  res.locals.authUser = donor
  await handleConfirmDonationInterest(
    { params: { donationId: requestId } } as never,
    res as unknown as Response
  )

  assert.equal(res.statusCode, 200)
  assert.equal(
    (res.body as { data: { status: string } }).data.status,
    'inprogress'
  )
  assert.equal(calls.length, 1)
  assert.equal(calls[0].filter.recipientId, ownerId)
  assert.equal(
    (calls[0].update.$setOnInsert as Record<string, unknown>)?.type,
    'normal_response'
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
