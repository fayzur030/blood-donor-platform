import { z } from 'zod'

export interface DonationRequestValidationMessages {
  recipientNameRequired: string
  bloodGroupRequired: string
  districtRequired: string
  upazilaRequired: string
  hospitalNameRequired: string
  fullAddressRequired: string
  donationDateRequired: string
  donationTimeRequired: string
  requestMessageRequired: string
  requestTypeRequired: string
  urgencyLevelRequired: string
  expiresAtRequired: string
  expiresAtFuture: string
}

export interface CommonDonationRequestValidationMessages {
  recipientNameRequired: string
  bloodGroupRequired: string
  districtRequired: string
  upazilaRequired: string
  hospitalNameRequired: string
  fullAddressRequired: string
  donationDateRequired: string
  donationTimeRequired: string
  contactInfoRequired: string
  requestMessageRequired: string
}

export const DEFAULT_COMMON_MESSAGES: CommonDonationRequestValidationMessages =
  {
    recipientNameRequired: 'Recipient name is required.',
    bloodGroupRequired: 'Select a blood group.',
    districtRequired: 'Select a district.',
    upazilaRequired: 'Select an upazila.',
    hospitalNameRequired: 'Hospital name is required.',
    fullAddressRequired: 'Full address is required.',
    donationDateRequired: 'Donation date is required.',
    donationTimeRequired: 'Donation time is required.',
    contactInfoRequired: 'Contact information is required.',
    requestMessageRequired: 'Request message is required.',
  }

const DEFAULT_MESSAGES: DonationRequestValidationMessages = {
  recipientNameRequired: 'Recipient name is required.',
  bloodGroupRequired: 'Select a blood group.',
  districtRequired: 'Select a district.',
  upazilaRequired: 'Select an upazila.',
  hospitalNameRequired: 'Hospital name is required.',
  fullAddressRequired: 'Full address is required.',
  donationDateRequired: 'Donation date is required.',
  donationTimeRequired: 'Donation time is required.',
  requestMessageRequired: 'Request message is required.',
  requestTypeRequired: 'Select a request type.',
  urgencyLevelRequired: 'Select an urgency level.',
  expiresAtRequired: 'Expiration date and time is required.',
  expiresAtFuture: 'Expiration date and time must be in the future.',
}

export function getCreateDonationRequestSchema(
  messages: DonationRequestValidationMessages = DEFAULT_MESSAGES
) {
  return z.object({
    recipientName: z.string().trim().min(1, messages.recipientNameRequired),
    bloodGroup: z.string().min(1, messages.bloodGroupRequired),
    district: z.string().min(1, messages.districtRequired),
    upazila: z.string().min(1, messages.upazilaRequired),
    hospitalName: z.string().trim().min(1, messages.hospitalNameRequired),
    fullAddress: z.string().trim().min(1, messages.fullAddressRequired),
    donationDate: z.string().min(1, messages.donationDateRequired),
    donationTime: z.string().min(1, messages.donationTimeRequired),
    requestMessage: z.string().trim().min(1, messages.requestMessageRequired),
    contactInfo: z.string().trim().optional(),
    requiredUnits: z.number().int().positive().optional(),
    requestType: z
      .enum(['normal', 'emergency'], {
        error: messages.requestTypeRequired,
      }),
    urgencyLevel: z
      .enum(['normal', 'urgent', 'critical'], {
        error: messages.urgencyLevelRequired,
      }),
    expiresAt: z.string().optional(),
  }).superRefine((values, context) => {
    if (values.requestType !== 'emergency') return

    if (!values.expiresAt) {
      context.addIssue({
        code: 'custom',
        path: ['expiresAt'],
        message: messages.expiresAtRequired,
      })
      return
    }

    const expirationTime = new Date(values.expiresAt).getTime()
    if (Number.isNaN(expirationTime) || expirationTime <= Date.now()) {
      context.addIssue({
        code: 'custom',
        path: ['expiresAt'],
        message: messages.expiresAtFuture,
      })
    }
  })
}

export const createDonationRequestSchema = getCreateDonationRequestSchema()

export type CreateDonationRequestFormValues = z.infer<
  typeof createDonationRequestSchema
>

function getBangladeshToday(): string {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Dhaka',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date())
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((item) => item.type === type)?.value ?? ''

  return `${part('year')}-${part('month')}-${part('day')}`
}

function isValidDonationDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false

  const date = new Date(`${value}T00:00:00.000Z`)
  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value &&
    value >= getBangladeshToday()
  )
}

export function getCommonDonationRequestSchema(
  messages: CommonDonationRequestValidationMessages = DEFAULT_COMMON_MESSAGES
) {
  return z.object({
    recipientName: z.string().trim().min(1, messages.recipientNameRequired),
    bloodGroup: z.string().min(1, messages.bloodGroupRequired),
    district: z.string().min(1, messages.districtRequired),
    upazila: z.string().min(1, messages.upazilaRequired),
    hospitalName: z.string().trim().min(1, messages.hospitalNameRequired),
    fullAddress: z.string().trim().min(1, messages.fullAddressRequired),
    donationDate: z
      .string()
      .min(1, messages.donationDateRequired)
      .refine(isValidDonationDate, messages.donationDateRequired),
    donationTime: z
      .string()
      .min(1, messages.donationTimeRequired)
      .regex(/^([01]\d|2[0-3]):[0-5]\d$/, messages.donationTimeRequired),
    contactInfo: z.string().trim().min(1, messages.contactInfoRequired),
    requestMessage: z.string().trim().min(1, messages.requestMessageRequired),
  })
}

export type CommonDonationRequestFormValues = z.infer<
  ReturnType<typeof getCommonDonationRequestSchema>
>
