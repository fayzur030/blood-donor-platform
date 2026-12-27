import { isValidObjectId } from 'mongoose'

import type { AuthenticatedUser } from '../../middlewares/authenticate.js'
import {
  findDistrictByName,
  isValidDistrictAndUpazila,
} from '../../shared/bangladesh-locations.js'
import type { FieldErrors } from '../../types/common.types.js'
import type {
  DonationRequestInput,
  DonationRequestPage,
  EmergencyDonationRequestsQuery,
  MyDonationRequestsQuery,
} from '../../types/donation.types.js'
import { isAllowedBloodGroup } from '../../utils/blood-groups.js'
import { parsePositiveIntegerValue } from '../../utils/pagination.js'
import { Profile } from '../users/profile.model.js'
import {
  DONATION_REQUEST_STATUSES,
  DONATION_REQUEST_TYPES,
  DonationRequest,
  URGENCY_LEVELS,
  type DonationRequestDocument,
  type DonationRequestStatus,
  type DonationRequestType,
  type UrgencyLevel,
} from './donation.model.js'

const STATUS_UPDATE_TARGETS = ['done', 'canceled'] as const

const DEFAULT_PAGE = 1
const DEFAULT_LIMIT = 10
const MAX_LIMIT = 50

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

function getTodayStartTimestamp(now: Date): number {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Dhaka',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now)
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((item) => item.type === type)?.value ?? ''

  return Date.UTC(
    Number(part('year')),
    Number(part('month')) - 1,
    Number(part('day'))
  )
}

function parseDonationDate(
  value: string,
  errors: FieldErrors,
  now: Date
): Date | null {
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

  if (date.getTime() < getTodayStartTimestamp(now)) {
    errors.donationDate = 'Donation date must be today or a future date.'
    return null
  }

  return date
}

function parseRequestType(
  value: unknown,
  errors: FieldErrors
): DonationRequestType | undefined {
  if (value === undefined || value === null || value === '') return undefined

  if (
    typeof value !== 'string' ||
    !DONATION_REQUEST_TYPES.includes(value as DonationRequestType)
  ) {
    errors.requestType = 'Select a valid request type.'
    return undefined
  }

  return value as DonationRequestType
}

function parseUrgencyLevel(
  value: unknown,
  errors: FieldErrors
): UrgencyLevel | undefined {
  if (value === undefined || value === null || value === '') return undefined

  if (
    typeof value !== 'string' ||
    !URGENCY_LEVELS.includes(value as UrgencyLevel)
  ) {
    errors.urgencyLevel = 'Select a valid urgency level.'
    return undefined
  }

  return value as UrgencyLevel
}

function parseExpirationDate(
  value: unknown,
  errors: FieldErrors
): Date | undefined {
  if (value === undefined || value === null || value === '') return undefined

  if (typeof value !== 'string') {
    errors.expiresAt = 'Enter a valid expiration date.'
    return undefined
  }

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    errors.expiresAt = 'Enter a valid expiration date.'
    return undefined
  }

  if (date.getTime() <= Date.now()) {
    errors.expiresAt = 'Expiration date must be in the future.'
    return undefined
  }

  return date
}

function parseRequiredUnits(
  value: unknown,
  errors: FieldErrors
): number | undefined {
  if (value === undefined || value === null || value === '') return undefined

  if (
    typeof value !== 'number' ||
    !Number.isSafeInteger(value) ||
    value < 1
  ) {
    errors.requiredUnits = 'Enter a valid number of required blood units.'
    return undefined
  }

  return value
}

function parseContactInfo(
  value: unknown,
  errors: FieldErrors
): string | undefined {
  if (value === undefined || value === null) return undefined

  if (typeof value !== 'string' || value.trim().length === 0) {
    errors.contactInfo = 'Enter valid contact information.'
    return undefined
  }

  return value.trim()
}

function validateDonationRequestInput(
  body: unknown,
  now = new Date()
): DonationRequestInput {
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
    : parseDonationDate(rawDonationDate, errors, now)
  const requestType = parseRequestType(input.requestType, errors)
  const urgencyLevel = parseUrgencyLevel(input.urgencyLevel, errors)
  const expiresAt = parseExpirationDate(input.expiresAt, errors)
  const requiredUnits = parseRequiredUnits(input.requiredUnits, errors)
  const contactInfo = parseContactInfo(input.contactInfo, errors)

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
    ...(requestType ? { requestType } : {}),
    ...(urgencyLevel ? { urgencyLevel } : {}),
    ...(expiresAt ? { expiresAt } : {}),
    ...(requiredUnits ? { requiredUnits } : {}),
    ...(contactInfo ? { contactInfo } : {}),
  }
}

async function getProfile(authUserId: string) {
  const profile = await Profile.findOne({ authUserId })

  if (!profile) {
    throw new DonationRequestServiceError(
      'Your profile could not be found.',
      403
    )
  }

  return profile
}

async function assertDonor(
  authUserId: string,
  action: 'manage' | 'donate' = 'manage'
) {
  const profile = await Profile.findOne({ authUserId })

  if (!profile) {
    throw new DonationRequestServiceError(
      'Your donor profile could not be found.',
      403
    )
  }

  if (profile.role !== 'donor') {
    const roleMessages = {
      manage: 'Only donors can manage donation requests.',
      donate: 'Only donors can confirm donations for donation requests.',
    }

    throw new DonationRequestServiceError(roleMessages[action], 403)
  }

  return profile
}

async function assertCanManageDonationRequests(authUserId: string) {
  const profile = await getProfile(authUserId)

  if (profile.status !== 'active') {
    throw new DonationRequestServiceError(
      'Your account is blocked and cannot manage donation requests.',
      403
    )
  }

  if (profile.role !== 'donor' && profile.role !== 'admin') {
    throw new DonationRequestServiceError(
      'Only donors and admins can manage donation requests.',
      403
    )
  }

  return profile
}

function getDonationRequestFilter(
  role: string,
  authUserId: string,
  donationId: string
) {
  return role === 'donor'
    ? { _id: donationId, requesterAuthUserId: authUserId }
    : { _id: donationId }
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

async function getDonationRequestPage(
  filter: Record<string, unknown>,
  page: number,
  limit: number
): Promise<DonationRequestPage> {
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
  body: unknown,
  now = new Date()
): Promise<DonationRequestDocument> {
  const profile = await getProfile(donor.authUserId)

  if (profile.status !== 'active') {
    throw new DonationRequestServiceError(
      'Your account is blocked and cannot create donation requests.',
      403
    )
  }

  if (profile.role !== 'donor' && profile.role !== 'admin') {
    throw new DonationRequestServiceError(
      'Only donors and admins can create donation requests.',
      403
    )
  }

  const input = validateDonationRequestInput(body, now)
  const requestType = input.requestType ?? 'normal'
  const urgencyLevel =
    input.urgencyLevel ?? (requestType === 'emergency' ? 'urgent' : 'normal')

  return DonationRequest.create({
    requesterAuthUserId: donor.authUserId,
    requesterName: donor.name,
    requesterEmail: donor.email,
    contactInfo: input.contactInfo ?? donor.email,
    ...input,
    requestType,
    urgencyLevel,
    status: 'pending',
  })
}

export async function listMyDonationRequests(
  donor: AuthenticatedUser,
  query: MyDonationRequestsQuery
): Promise<DonationRequestPage> {
  await assertDonor(donor.authUserId)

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

  return getDonationRequestPage(filter, page, limit)
}

export async function updateDonationRequest(
  requester: AuthenticatedUser,
  donationId: unknown,
  body: unknown
): Promise<DonationRequestDocument> {
  const profile = await assertCanManageDonationRequests(requester.authUserId)
  const id = parseDonationRequestId(donationId)
  const filter = getDonationRequestFilter(
    profile.role,
    requester.authUserId,
    id
  )
  const request = await DonationRequest.findOne(filter)

  if (!request) {
    throw new DonationRequestServiceError('Donation request not found.', 404)
  }

  const input = validateDonationRequestInput(body)

  if (input.requestType === 'normal' && !input.urgencyLevel) {
    input.urgencyLevel = 'normal'
  }
  if (input.requestType === 'emergency' && !input.urgencyLevel) {
    input.urgencyLevel = 'urgent'
  }

  request.set(input)

  return request.save()
}

export async function deleteDonationRequest(
  requester: AuthenticatedUser,
  donationId: unknown
): Promise<void> {
  const profile = await assertCanManageDonationRequests(requester.authUserId)
  const id = parseDonationRequestId(donationId)
  const filter = getDonationRequestFilter(
    profile.role,
    requester.authUserId,
    id
  )
  const deleted = await DonationRequest.findOneAndDelete(filter)

  if (!deleted) {
    throw new DonationRequestServiceError('Donation request not found.', 404)
  }
}

function parseEmergencyBloodGroup(value: unknown, errors: FieldErrors) {
  if (
    value === undefined ||
    value === null ||
    value === '' ||
    value === 'all'
  ) {
    return undefined
  }

  if (typeof value !== 'string' || !isAllowedBloodGroup(value)) {
    errors.bloodGroup = 'Select a valid blood group.'
    return undefined
  }

  return value
}

function parseEmergencyUrgencyLevel(value: unknown, errors: FieldErrors) {
  if (
    value === undefined ||
    value === null ||
    value === '' ||
    value === 'all'
  ) {
    return undefined
  }

  if (
    typeof value !== 'string' ||
    !URGENCY_LEVELS.includes(value as UrgencyLevel)
  ) {
    errors.urgencyLevel = 'Select a valid urgency level.'
    return undefined
  }

  return value as UrgencyLevel
}

function parseEmergencyLocation(
  value: unknown,
  field: 'district' | 'upazila',
  errors: FieldErrors
) {
  if (value === undefined || value === null || value === '') return undefined

  if (
    typeof value !== 'string' ||
    value.trim().length === 0 ||
    value.trim().length > 100
  ) {
    errors[field] = 'Select a valid location.'
    return undefined
  }

  return value.trim()
}

function parseEmergencyDonationRequestsQuery(
  query: EmergencyDonationRequestsQuery
) {
  const errors: FieldErrors = {}
  const bloodGroup = parseEmergencyBloodGroup(query.bloodGroup, errors)
  const urgencyLevel = parseEmergencyUrgencyLevel(query.urgencyLevel, errors)
  const district = parseEmergencyLocation(
    query.district,
    'district',
    errors
  )
  const upazila = parseEmergencyLocation(query.upazila, 'upazila', errors)

  if (district && !findDistrictByName(district)) {
    errors.district = 'Select a valid district.'
  } else if (
    district &&
    upazila &&
    !isValidDistrictAndUpazila(district, upazila)
  ) {
    errors.upazila = 'Select a valid upazila for the selected district.'
  }

  if (upazila && !district) {
    errors.upazila = 'Select a district before selecting an upazila.'
  }

  const { page, limit } = parsePaginationQuery(query)

  if (Object.keys(errors).length > 0) {
    throw new DonationRequestServiceError(
      'Please correct the highlighted fields.',
      400,
      errors
    )
  }

  return { bloodGroup, urgencyLevel, district, upazila, page, limit }
}

function getActiveExpiryFilter(now: Date) {
  return {
    $or: [
      { expiresAt: { $exists: false } },
      { expiresAt: null },
      { expiresAt: { $gt: now } },
    ],
  }
}

export async function listEmergencyDonationRequests(
  query: EmergencyDonationRequestsQuery,
  now = new Date()
): Promise<DonationRequestPage> {
  const { bloodGroup, urgencyLevel, district, upazila, page, limit } =
    parseEmergencyDonationRequestsQuery(query)
  const filter: Record<string, unknown> = {
    requestType: 'emergency',
    status: 'pending',
    ...(bloodGroup ? { bloodGroup } : {}),
    ...(urgencyLevel ? { urgencyLevel } : {}),
    ...(district ? { district } : {}),
    ...(upazila ? { upazila } : {}),
    ...getActiveExpiryFilter(now),
  }
  const skip = (page - 1) * limit

  const [requests, total] = await Promise.all([
    DonationRequest.aggregate<DonationRequestDocument>([
      { $match: filter },
      {
        $addFields: {
          urgencyOrder: {
            $switch: {
              branches: [
                { case: { $eq: ['$urgencyLevel', 'critical'] }, then: 0 },
                { case: { $eq: ['$urgencyLevel', 'urgent'] }, then: 1 },
              ],
              default: 2,
            },
          },
        },
      },
      { $sort: { urgencyOrder: 1, createdAt: -1, _id: -1 } },
      { $skip: skip },
      { $limit: limit },
    ]),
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

export async function listPendingDonationRequests(
  query: MyDonationRequestsQuery,
  now = new Date()
): Promise<DonationRequestPage> {
  const { page, limit } = parsePaginationQuery(query)
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Dhaka',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now)
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((item) => item.type === type)?.value ?? ''
  const today = new Date(
    `${part('year')}-${part('month')}-${part('day')}T00:00:00.000Z`
  )
  const currentTime = `${part('hour')}:${part('minute')}`
  const filter = {
    requestType: { $in: ['normal', null] },
    status: 'pending' as const,
    $or: [
      { donationDate: { $gt: today } },
      { donationDate: today, donationTime: { $gt: currentTime } },
    ],
    $and: [getActiveExpiryFilter(now)],
  }

  return getDonationRequestPage(filter, page, limit)
}

export async function getDonationRequest(
  viewer: AuthenticatedUser,
  donationId: unknown
): Promise<DonationRequestDocument> {
  const profile = await getProfile(viewer.authUserId)

  const id = parseDonationRequestId(donationId)
  const request = await DonationRequest.findById(id)

  if (!request) {
    throw new DonationRequestServiceError('Donation request not found.', 404)
  }

  if (profile.status !== 'active' || profile.role === 'donor') {
    const isRequester = request.requesterAuthUserId === viewer.authUserId
    const isConfirmedDonor = request.donorAuthUserId === viewer.authUserId

    if (!isRequester && !isConfirmedDonor && request.status !== 'pending') {
      throw new DonationRequestServiceError('Donation request not found.', 404)
    }
  }

  return request
}

export async function canViewDonationRequestContactInfo(
  viewer: AuthenticatedUser,
  request: DonationRequestDocument
): Promise<boolean> {
  if (
    request.requesterAuthUserId === viewer.authUserId ||
    request.donorAuthUserId === viewer.authUserId
  ) {
    return true
  }

  const profile = await getProfile(viewer.authUserId)
  return profile.role === 'admin' && profile.status === 'active'
}

export async function confirmDonationInterest(
  donor: AuthenticatedUser,
  donationId: unknown
): Promise<DonationRequestDocument> {
  const donorProfile = await assertDonor(donor.authUserId, 'donate')

  if (donorProfile.status !== 'active') {
    throw new DonationRequestServiceError(
      'Your account is blocked and cannot confirm donations.',
      403
    )
  }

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

  if (request.requestType === 'emergency') {
    throw new DonationRequestServiceError(
      'Emergency requests must be handled through the emergency response flow.',
      400
    )
  }

  if (request.status !== 'pending') {
    throw new DonationRequestServiceError(
      'Only pending donation requests can be confirmed for donation.',
      400
    )
  }

  if (request.expiresAt && request.expiresAt.getTime() <= Date.now()) {
    throw new DonationRequestServiceError(
      'This donation request has expired and no longer accepts donor responses.',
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
): Promise<DonationRequestPage> {
  const profile = await getProfile(viewer.authUserId)

  if (profile.status !== 'active') {
    throw new DonationRequestServiceError(
      'Your account is blocked and cannot view all donation requests.',
      403
    )
  }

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

  return getDonationRequestPage(filter, page, limit)
}

export async function updateDonationRequestStatus(
  requester: AuthenticatedUser,
  donationId: unknown,
  body: unknown
): Promise<DonationRequestDocument> {
  const profile = await getProfile(requester.authUserId)

  if (profile.status !== 'active') {
    throw new DonationRequestServiceError(
      'Your account is blocked and cannot update donation request statuses.',
      403
    )
  }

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
  const filter = getDonationRequestFilter(
    profile.role,
    requester.authUserId,
    id
  )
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
