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
