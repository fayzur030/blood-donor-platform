import assert from 'node:assert/strict'
import { afterEach, test, mock } from 'node:test'
import type { Response } from 'express'

import { authDatabase } from '../src/config/database.js'
import { DonationRequest } from '../src/modules/donations/donation.model.js'
import { Report } from '../src/modules/reports/report.model.js'
import {
  createReport,
  listReports,
  ReportServiceError,
  updateReportStatus,
} from '../src/modules/reports/report.service.js'
import { handleCreateReport } from '../src/modules/reports/report.controller.js'
import { Profile } from '../src/modules/users/profile.model.js'

const reporterId = '507f1f77bcf86cd799439001'
const targetId = '507f1f77bcf86cd799439002'
const requestId = '507f1f77bcf86cd799439003'
const adminId = '507f1f77bcf86cd799439004'
const reportId = '507f1f77bcf86cd799439005'

const reporter = {
  authUserId: reporterId,
  name: 'Reporter',
  email: 'reporter@example.com',
}
const admin = {
  authUserId: adminId,
  name: 'Admin',
  email: 'admin@example.com',
}

function stubProfiles(profiles: Record<string, Record<string, unknown>>) {
  mock.method(Profile, 'findOne', (async (query: { authUserId: string }) =>
    profiles[query.authUserId] ?? null) as unknown as typeof Profile.findOne)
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

test('active user can report an active donor profile', async () => {
  stubProfiles({
    [reporterId]: { status: 'active', role: 'donor' },
    [targetId]: { status: 'active', role: 'donor' },
  })
  mock.method(
    Report,
    'findOne',
    (async () => null) as unknown as typeof Report.findOne,
  )
  let created: Record<string, unknown> | undefined
  mock.method(Report, 'create', (async (data: Record<string, unknown>) => {
    created = data
    return {
      _id: { toString: () => reportId },
      status: 'pending',
      createdAt: new Date('2026-12-25T10:00:00.000Z'),
    }
  }) as unknown as typeof Report.create)

  const result = await createReport(reporter, {
    targetType: 'donor_profile',
    targetId,
    reason: 'inaccurate_information',
    details: 'Wrong blood group.',
  })

  assert.equal(created?.reporterAuthUserId, reporterId)
  assert.equal(created?.status, 'pending')
  assert.equal(result.status, 'pending')
  assert.equal(result.reporterAuthUserId, undefined)
  assert.equal(result.details, undefined)
})

test('active user can report a donation request they are not involved in', async () => {
  stubProfiles({ [reporterId]: { status: 'active', role: 'donor' } })
  mock.method(DonationRequest, 'findById', (async () => ({
    requesterAuthUserId: '507f1f77bcf86cd799439099',
    donorAuthUserId: undefined,
  })) as unknown as typeof DonationRequest.findById)
  mock.method(
    Report,
    'findOne',
    (async () => null) as unknown as typeof Report.findOne,
  )
  mock.method(Report, 'create', (async () => ({
    _id: { toString: () => reportId },
    status: 'pending',
    createdAt: new Date(),
  })) as unknown as typeof Report.create)

  await assert.doesNotReject(() =>
    createReport(reporter, {
      targetType: 'donation_request',
      targetId: requestId,
      reason: 'spam',
    }),
  )
})

test('users cannot report their own profile or own request', async () => {
  stubProfiles({
    [reporterId]: { status: 'active', role: 'donor' },
    [requestId]: { status: 'active', role: 'donor' },
  })
  mock.method(DonationRequest, 'findById', (async () => ({
    requesterAuthUserId: reporterId,
    donorAuthUserId: undefined,
  })) as unknown as typeof DonationRequest.findById)

  await assert.rejects(
    () =>
      createReport(reporter, {
        targetType: 'donor_profile',
        targetId: reporterId,
        reason: 'spam',
      }),
    (error: unknown) => {
      assert.ok(error instanceof ReportServiceError)
      assert.equal(error.statusCode, 403)
      return true
    },
  )

  await assert.rejects(
    () =>
      createReport(reporter, {
        targetType: 'donation_request',
        targetId: requestId,
        reason: 'spam',
      }),
    (error: unknown) => {
      assert.ok(error instanceof ReportServiceError)
      assert.equal(error.statusCode, 403)
      return true
    },
  )
})

test('duplicate active reports are rejected', async () => {
  stubProfiles({
    [reporterId]: { status: 'active', role: 'donor' },
    [targetId]: { status: 'active', role: 'donor' },
  })
  mock.method(Report, 'findOne', (async () => ({
    _id: { toString: () => reportId },
  })) as unknown as typeof Report.findOne)

  await assert.rejects(
    () =>
      createReport(reporter, {
        targetType: 'donor_profile',
        targetId,
        reason: 'spam',
      }),
    (error: unknown) => {
      assert.ok(error instanceof ReportServiceError)
      assert.equal(error.statusCode, 409)
      return true
    },
  )
})

test('inactive reporters cannot submit reports', async () => {
  stubProfiles({ [reporterId]: { status: 'blocked', role: 'donor' } })

  await assert.rejects(
    () =>
      createReport(reporter, {
        targetType: 'donor_profile',
        targetId,
        reason: 'spam',
      }),
    (error: unknown) => {
      assert.ok(error instanceof ReportServiceError)
      assert.equal(error.statusCode, 403)
      return true
    },
  )
})

test('report input is validated', async () => {
  await assert.rejects(
    () =>
      createReport(reporter, {
        targetType: 'unknown',
        targetId,
        reason: 'spam',
      }),
    (error: unknown) => {
      assert.ok(error instanceof ReportServiceError)
      assert.equal(error.statusCode, 400)
      assert.ok(error.fieldErrors?.targetType)
      return true
    },
  )

  await assert.rejects(
    () =>
      createReport(reporter, {
        targetType: 'donor_profile',
        targetId,
        reason: 'other',
        details: 'x'.repeat(1001),
      }),
    (error: unknown) => {
      assert.ok(error instanceof ReportServiceError)
      assert.equal(error.statusCode, 400)
      assert.ok(error.fieldErrors?.details)
      return true
    },
  )
})

test('admin can list paginated reports with reporter details', async () => {
  stubProfiles({ [adminId]: { status: 'active', role: 'admin' } })
  let capturedFilter: Record<string, unknown> | undefined
  mock.method(Report, 'find', ((filter: Record<string, unknown>) => {
    capturedFilter = filter
    const query = {
      sort: () => query,
      skip: () => query,
      limit: async () => [
        {
          _id: { toString: () => reportId },
          reporterAuthUserId: reporterId,
          targetType: 'donor_profile',
          targetId,
          reason: 'spam',
          details: 'Details only for admin.',
          status: 'pending',
          createdAt: new Date('2026-12-25T10:00:00.000Z'),
          updatedAt: new Date('2026-12-25T10:00:00.000Z'),
        },
      ],
    }
    return query
  }) as unknown as typeof Report.find)
  mock.method(
    Report,
    'countDocuments',
    (async () => 1) as unknown as typeof Report.countDocuments,
  )
  mock.method(authDatabase, 'collection', (() => ({
    find: () => ({
      toArray: async () => [
        {
          _id: reporterId,
          name: 'Reporter',
          email: 'reporter@example.com',
        },
      ],
    }),
  })) as unknown as typeof authDatabase.collection)

  const result = await listReports(admin, {
    status: 'pending',
    targetType: 'donor_profile',
    page: '1',
    limit: '5',
  })

  assert.deepEqual(capturedFilter, {
    status: 'pending',
    targetType: 'donor_profile',
  })
  assert.equal(result.pagination.limit, 5)
  assert.equal(result.reports[0].reporter.email, 'reporter@example.com')
  assert.equal(result.reports[0].details, 'Details only for admin.')
})

test('non-admins cannot list reports', async () => {
  stubProfiles({ [reporterId]: { status: 'active', role: 'donor' } })

  await assert.rejects(
    () => listReports(reporter, {}),
    (error: unknown) => {
      assert.ok(error instanceof ReportServiceError)
      assert.equal(error.statusCode, 403)
      return true
    },
  )
})

test('admin can update allowed status transition', async () => {
  stubProfiles({ [adminId]: { status: 'active', role: 'admin' } })
  let saved = false
  mock.method(Report, 'findById', (async () => ({
    _id: { toString: () => reportId },
    reporterAuthUserId: reporterId,
    targetType: 'donor_profile',
    targetId,
    reason: 'spam',
    status: 'pending',
    save: async () => {
      saved = true
    },
  })) as unknown as typeof Report.findById)
  mock.method(authDatabase, 'collection', (() => ({
    find: () => ({ toArray: async () => [] }),
  })) as unknown as typeof authDatabase.collection)

  const result = await updateReportStatus(admin, reportId, { status: 'reviewed' })

  assert.equal(saved, true)
  assert.equal(result.status, 'reviewed')
})

test('invalid status transitions are rejected', async () => {
  stubProfiles({ [adminId]: { status: 'active', role: 'admin' } })
  mock.method(Report, 'findById', (async () => ({
    _id: { toString: () => reportId },
    reporterAuthUserId: reporterId,
    status: 'resolved',
    save: async () => {},
  })) as unknown as typeof Report.findById)

  await assert.rejects(
    () => updateReportStatus(admin, reportId, { status: 'pending' }),
    (error: unknown) => {
      assert.ok(error instanceof ReportServiceError)
      assert.equal(error.statusCode, 400)
      assert.ok(error.fieldErrors?.status)
      return true
    },
  )
})

test('report controller rejects unauthenticated requests', async () => {
  const res = makeRes()

  await handleCreateReport({ body: {} } as never, res as unknown as Response)

  assert.equal(res.statusCode, 401)
})
