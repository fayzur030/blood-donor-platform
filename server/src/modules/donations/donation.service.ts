import { isValidObjectId } from 'mongoose'

import type { AuthenticatedUser } from '../../middlewares/authenticate.js'
import {
  findDistrictByName,
  isValidDistrictAndUpazila,
} from '../../shared/bangladesh-locations.js'
import { isAllowedBloodGroup } from '../../utils/blood-groups.js'
import { parsePositiveIntegerValue } from '../../utils/pagination.js'
import { Profile } from '../users/profile.model.js'
import {
  DONATION_REQUEST_STATUSES,
  DonationRequest,
  type DonationRequestDocument,
  type DonationRequestStatus,
} from './donation.model.js'

const STATUS_UPDATE_TARGETS = ['done', 'canceled'] as const

const DEFAULT_PAGE = 1
const DEFAULT_LIMIT = 10
const MAX_LIMIT = 50

type DonationRequestInput = {
  recipientName: string
  bloodGroup: string
  district: string
  upazila: string
  hospitalName: string
  fullAddress: string
  donationDate: Date
  donationTime: string
  requestMessage: string
}

type FieldErrors = Record<string, string>

export type MyDonationRequestsQuery = {
  status?: unknown
  bloodGroup?: unknown
  page?: unknown
  limit?: unknown
}

export class DonationRequestServiceError extends Error {
  constructor(
    message: string,
    readonly statusCode: number,
    readonly fieldErrors?: FieldErrors
  ) {
    super(message)
    this.name = 'DonationRequestServiceError'
  }
}

function requireString(
  input: Record<string, unknown>,
  field: string,
  label: string,
  errors: FieldErrors
): string {
  const value = input[field]

  if (typeof value !== 'string' || value.trim().length === 0) {
    errors[field] = `${label} is required.`
    return ''
  }

  return value.trim()
}

function getTodayStartTimestamp(): number {
  const now = new Date()
  return Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
}

function parseDonationDate(value: string, errors: FieldErrors): Date | null {
  if (!value) return null

  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    errors.donationDate = 'Enter a valid donation date.'
    return null
  }

  const date = new Date(`${value}T00:00:00.000Z`)

  if (
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
  ) {
    errors.donationDate = 'Enter a valid donation date.'
    return null
  }

  if (date.getTime() < getTodayStartTimestamp()) {
    errors.donationDate = 'Donation date must be today or a future date.'
    return null
  }

  return date
}

function validateDonationRequestInput(body: unknown): DonationRequestInput {
  const errors: FieldErrors = {}

  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    throw new DonationRequestServiceError(
      'Please correct the highlighted fields.',
      400,
      { form: 'Enter valid donation request information.' }
    )
  }

  const input = body as Record<string, unknown>

  const recipientName = requireString(
    input,
    'recipientName',
    'Recipient name',
    errors
  )
  const bloodGroup = requireString(input, 'bloodGroup', 'Blood group', errors)
  const district = requireString(input, 'district', 'District', errors)
  const upazila = requireString(input, 'upazila', 'Upazila', errors)
  const hospitalName = requireString(
    input,
    'hospitalName',
    'Hospital name',
    errors
  )
  const fullAddress = requireString(
    input,
    'fullAddress',
    'Full address',
    errors
  )
  const donationTime = requireString(
    input,
    'donationTime',
    'Donation time',
    errors
  )
  const requestMessage = requireString(
    input,
    'requestMessage',
    'Request message',
    errors
  )

  if (bloodGroup && !isAllowedBloodGroup(bloodGroup)) {
    errors.bloodGroup = 'Select a valid blood group.'
  }

  if (district && !findDistrictByName(district)) {
    errors.district = 'Select a valid district.'
  } else if (
    district &&
    upazila &&
    !isValidDistrictAndUpazila(district, upazila)
  ) {
    errors.upazila = 'Select a valid upazila for the selected district.'
  }

  if (donationTime && !/^([01]\d|2[0-3]):[0-5]\d$/.test(donationTime)) {
    errors.donationTime = 'Enter a valid donation time.'
  }

  const rawDonationDate = requireString(
    input,
    'donationDate',
    'Donation date',
    errors
  )
  const donationDate = errors.donationDate
    ? null
    : parseDonationDate(rawDonationDate, errors)

  if (Object.keys(errors).length > 0 || !donationDate) {
    throw new DonationRequestServiceError(
      'Please correct the highlighted fields.',
      400,
      errors
    )
  }

  return {
    recipientName,
    bloodGroup,
    district,
    upazila,
    hospitalName,
    fullAddress,
    donationDate,
    donationTime,
    requestMessage,
  }
}

async function assertActiveDonor(
  authUserId: string,
  action: 'create' | 'manage' | 'donate' = 'manage'
) {
  const profile = await Profile.findOne({
    authUserId,
  })

  if (!profile) {
    throw new DonationRequestServiceError(
      'Your donor profile could not be found.',
      403
    )
  }

  if (profile.status !== 'active') {
    const blockedMessages = {
      create: 'Your account is blocked and cannot create donation requests.',
      manage: 'Your account is blocked and cannot manage donation requests.',
      donate:
        'Your account is blocked and cannot confirm donations for donation requests.',
    }

    throw new DonationRequestServiceError(blockedMessages[action], 403)
  }

  if (profile.role !== 'donor') {
    const roleMessages = {
      create: 'Only donors can create donation requests.',
      manage: 'Only donors can manage donation requests.',
      donate: 'Only donors can confirm donations for donation requests.',
    }

    throw new DonationRequestServiceError(roleMessages[action], 403)
  }

  return profile
}

async function assertActiveProfile(
  authUserId: string,
  blockedMessage: string
) {
  const profile = await Profile.findOne({ authUserId })

  if (!profile) {
    throw new DonationRequestServiceError(
      'Your profile could not be found.',
      403
    )
  }

  if (profile.status !== 'active') {
    throw new DonationRequestServiceError(blockedMessage, 403)
  }

  return profile
}

function parseDonationRequestId(donationId: unknown): string {
  if (typeof donationId !== 'string' || !isValidObjectId(donationId)) {
    throw new DonationRequestServiceError('Donation request not found.', 404)
  }

  return donationId
}

function parsePositiveInteger(
  value: unknown,
  field: string,
  fallback: number,
  max?: number
): number {
  const result = parsePositiveIntegerValue(value, field, fallback, max)

  if (typeof result === 'string') {
    throw new DonationRequestServiceError(
      'Please correct the highlighted fields.',
      400,
      { [field]: result }
    )
  }

  return result
}

function parsePaginationQuery(query: MyDonationRequestsQuery) {
  const page = parsePositiveInteger(query.page, 'page', DEFAULT_PAGE)
  const limit = parsePositiveInteger(query.limit, 'limit', DEFAULT_LIMIT, MAX_LIMIT)

  return { page, limit }
}

function parseMyDonationRequestsQuery(query: MyDonationRequestsQuery) {
  const statusValue = query.status
  let status: DonationRequestStatus | undefined

  if (statusValue !== undefined && statusValue !== '' && statusValue !== 'all') {
    if (
      typeof statusValue !== 'string' ||
      !DONATION_REQUEST_STATUSES.includes(
        statusValue as DonationRequestStatus
      )
    ) {
      throw new DonationRequestServiceError(
        'Please correct the highlighted fields.',
        400,
        { status: 'Select a valid request status.' }
      )
    }

    status = statusValue as DonationRequestStatus
  }

  const bloodGroupValue = query.bloodGroup
  let bloodGroup: string | undefined

  if (
    bloodGroupValue !== undefined &&
    bloodGroupValue !== '' &&
    bloodGroupValue !== 'all'
  ) {
    if (typeof bloodGroupValue !== 'string' || !isAllowedBloodGroup(bloodGroupValue)) {
      throw new DonationRequestServiceError(
        'Please correct the highlighted fields.',
        400,
        { bloodGroup: 'Select a valid blood group.' }
      )
    }

    bloodGroup = bloodGroupValue
  }

  const { page, limit } = parsePaginationQuery(query)

  return { status, bloodGroup, page, limit }
}

function parseStatusUpdateBody(body: unknown): DonationRequestStatus {
  const status =
    typeof body === 'object' && body !== null && !Array.isArray(body)
      ? (body as Record<string, unknown>).status
      : undefined

  if (
    typeof status !== 'string' ||
    !DONATION_REQUEST_STATUSES.includes(status as DonationRequestStatus)
  ) {
    throw new DonationRequestServiceError(
      'Please correct the highlighted fields.',
      400,
      { status: 'Select a valid status update.' }
    )
  }

  return status as DonationRequestStatus
}

export async function createDonationRequest(
  donor: AuthenticatedUser,
  body: unknown
): Promise<DonationRequestDocument> {
  const profile = await assertActiveProfile(
    donor.authUserId,
    'Your account is blocked and cannot create donation requests.'
  )

  if (profile.role !== 'donor' && profile.role !== 'admin') {
    throw new DonationRequestServiceError(
      'Only donors and admins can create donation requests.',
      403
    )
  }

  const input = validateDonationRequestInput(body)

  return DonationRequest.create({
    requesterAuthUserId: donor.authUserId,
    requesterName: donor.name,
    requesterEmail: donor.email,
    ...input,
    status: 'pending',
  })
}

export async function listMyDonationRequests(
  donor: AuthenticatedUser,
  query: MyDonationRequestsQuery
): Promise<{
  requests: DonationRequestDocument[]
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}> {
  await assertActiveDonor(donor.authUserId)

  const { status, bloodGroup, page, limit } =
    parseMyDonationRequestsQuery(query)
  const filter: Record<string, unknown> = {
    requesterAuthUserId: donor.authUserId,
  }

  if (status) {
    filter.status = status
  }

  if (bloodGroup) {
    filter.bloodGroup = bloodGroup
  }

  const skip = (page - 1) * limit

  const [requests, total] = await Promise.all([
    DonationRequest.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit),
    DonationRequest.countDocuments(filter),
  ])

  return {
    requests,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  }
}

//todo: update Donation request

export async function updateDonationRequest(
  requester: AuthenticatedUser,
  donationId: unknown,
  body: unknown
): Promise<DonationRequestDocument> {
  const profile = await assertActiveProfile(
    requester.authUserId,
    'Your account is blocked and cannot manage donation requests.'
  )

  if (profile.role !== 'donor' && profile.role !== 'admin') {
    throw new DonationRequestServiceError(
      'Only donors and admins can manage donation requests.',
      403
    )
  }

  const id = parseDonationRequestId(donationId)
  const filter = profile.role === 'donor'
    ? { _id: id, requesterAuthUserId: requester.authUserId }
    : { _id: id }
  const request = await DonationRequest.findOne(filter)

  if (!request) {
    throw new DonationRequestServiceError('Donation request not found.', 404)
  }

  const input = validateDonationRequestInput(body)
  request.set(input)

  return request.save()
}

//todo: update Donation request
export async function deleteDonationRequest(
  requester: AuthenticatedUser,
  donationId: unknown
): Promise<void> {
  const profile = await assertActiveProfile(
    requester.authUserId,
    'Your account is blocked and cannot manage donation requests.'
  )

  if (profile.role !== 'donor' && profile.role !== 'admin') {
    throw new DonationRequestServiceError(
      'Only donors and admins can manage donation requests.',
      403
    )
  }

  const id = parseDonationRequestId(donationId)
  const filter = profile.role === 'donor'
    ? { _id: id, requesterAuthUserId: requester.authUserId }
    : { _id: id }
  const deleted = await DonationRequest.findOneAndDelete(filter)

  if (!deleted) {
    throw new DonationRequestServiceError('Donation request not found.', 404)
  }
}

export async function listPendingDonationRequests(
  query: MyDonationRequestsQuery
): Promise<{
  requests: DonationRequestDocument[]
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}> {
  const { page, limit } = parsePaginationQuery(query)
  const filter = { status: 'pending' as const }
  const skip = (page - 1) * limit

  const [requests, total] = await Promise.all([
    DonationRequest.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit),
    DonationRequest.countDocuments(filter),
  ])

  return {
    requests,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  }
}

export async function getDonationRequest(
  viewer: AuthenticatedUser,
  donationId: unknown
): Promise<DonationRequestDocument> {
  const profile = await assertActiveProfile(
    viewer.authUserId,
    'Your account is blocked and cannot view donation request details.'
  )

  const id = parseDonationRequestId(donationId)
  const request = await DonationRequest.findById(id)

  if (!request) {
    throw new DonationRequestServiceError('Donation request not found.', 404)
  }

  if (profile.role === 'donor') {
    const isRequester = request.requesterAuthUserId === viewer.authUserId
    const isConfirmedDonor = request.donorAuthUserId === viewer.authUserId

    if (!isRequester && !isConfirmedDonor && request.status !== 'pending') {
      throw new DonationRequestServiceError('Donation request not found.', 404)
    }
  }

  return request
}

export async function confirmDonationInterest(
  donor: AuthenticatedUser,
  donationId: unknown
): Promise<DonationRequestDocument> {
  await assertActiveDonor(donor.authUserId, 'donate')

  const id = parseDonationRequestId(donationId)
  const request = await DonationRequest.findById(id)

  if (!request) {
    throw new DonationRequestServiceError('Donation request not found.', 404)
  }

  if (request.requesterAuthUserId === donor.authUserId) {
    throw new DonationRequestServiceError(
      'You cannot donate to your own donation request.',
      403
    )
  }

  if (request.status !== 'pending') {
    throw new DonationRequestServiceError(
      'Only pending donation requests can be confirmed for donation.',
      400
    )
  }

  const updated = await DonationRequest.findOneAndUpdate(
    { _id: id, status: 'pending' },
    {
      $set: {
        status: 'inprogress',
        donorAuthUserId: donor.authUserId,
        donorName: donor.name,
        donorEmail: donor.email,
      },
    },
    { returnDocument: 'after', runValidators: true }
  )

  if (!updated) {
    throw new DonationRequestServiceError(
      'Only pending donation requests can be confirmed for donation.',
      400
    )
  }

  return updated
}

export async function listAllDonationRequests(
  viewer: AuthenticatedUser,
  query: MyDonationRequestsQuery
): Promise<{
  requests: DonationRequestDocument[]
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}> {
  const profile = await assertActiveProfile(
    viewer.authUserId,
    'Your account is blocked and cannot view all donation requests.'
  )

  if (profile.role !== 'volunteer' && profile.role !== 'admin') {
    throw new DonationRequestServiceError(
      'Only volunteers and admins can view all donation requests.',
      403
    )
  }

  const { status, bloodGroup, page, limit } =
    parseMyDonationRequestsQuery(query)
  const filter: Record<string, unknown> = {}

  if (status) {
    filter.status = status
  }

  if (bloodGroup) {
    filter.bloodGroup = bloodGroup
  }

  const skip = (page - 1) * limit

  const [requests, total] = await Promise.all([
    DonationRequest.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit),
    DonationRequest.countDocuments(filter),
  ])

  return {
    requests,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  }
}

export async function updateDonationRequestStatus(
  requester: AuthenticatedUser,
  donationId: unknown,
  body: unknown
): Promise<DonationRequestDocument> {
  const profile = await assertActiveProfile(
    requester.authUserId,
    'Your account is blocked and cannot update donation request statuses.'
  )

  if (profile.role === 'admin') {
    throw new DonationRequestServiceError(
      'Admins cannot update donation request statuses.',
      403
    )
  }

  if (profile.role !== 'donor' && profile.role !== 'volunteer') {
    throw new DonationRequestServiceError(
      'You do not have permission to update donation request statuses.',
      403
    )
  }

  const id = parseDonationRequestId(donationId)
  const filter =
    profile.role === 'donor'
      ? { _id: id, requesterAuthUserId: requester.authUserId }
      : { _id: id }
  const request = await DonationRequest.findOne(filter)

  if (!request) {
    throw new DonationRequestServiceError('Donation request not found.', 404)
  }

  const targetStatus = parseStatusUpdateBody(body)

  if (profile.role === 'volunteer') {
    request.status = targetStatus
    return request.save()
  }

  if (!STATUS_UPDATE_TARGETS.includes(targetStatus as 'done' | 'canceled')) {
    throw new DonationRequestServiceError(
      'Donors can only mark inprogress requests as done or canceled.',
      400,
      { status: 'Select a valid status update.' }
    )
  }

  if (request.status !== 'inprogress') {
    throw new DonationRequestServiceError(
      'Only inprogress donation requests can be marked as done or canceled.',
      400
    )
  }

  request.status = targetStatus

  return request.save()
}
