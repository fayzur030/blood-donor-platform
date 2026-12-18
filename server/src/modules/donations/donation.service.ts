import type { AuthenticatedUser } from '../../middlewares/authenticate.js'
import { Profile } from '../users/profile.model.js'
import {
  DonationRequest,
  type DonationRequestDocument,
} from './donation.model.js'

const ALLOWED_BLOOD_GROUPS = [
  'A+',
  'A-',
  'B+',
  'B-',
  'AB+',
  'AB-',
  'O+',
  'O-',
] as const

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

  if (
    bloodGroup &&
    !ALLOWED_BLOOD_GROUPS.includes(
      bloodGroup as (typeof ALLOWED_BLOOD_GROUPS)[number]
    )
  ) {
    errors.bloodGroup = 'Select a valid blood group.'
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

export async function createDonationRequest(
  donor: AuthenticatedUser,
  body: unknown
): Promise<DonationRequestDocument> {
  const profile = await Profile.findOne({
    authUserId: donor.authUserId,
  })

  if (!profile) {
    throw new DonationRequestServiceError(
      'Your donor profile could not be found.',
      403
    )
  }

  if (profile.status !== 'active') {
    throw new DonationRequestServiceError(
      'Your account is blocked and cannot create donation requests.',
      403
    )
  }

  if (profile.role !== 'donor') {
    throw new DonationRequestServiceError(
      'Only donors can create donation requests.',
      403
    )
  }

  const input = validateDonationRequestInput(body)
  // console.log(input)

  return DonationRequest.create({
    requesterAuthUserId: donor.authUserId,
    requesterName: donor.name,
    requesterEmail: donor.email,
    ...input,
    status: 'pending',
  })
}
