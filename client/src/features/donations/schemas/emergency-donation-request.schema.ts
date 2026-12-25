import { z } from 'zod'

import {
  getCommonDonationRequestSchema,
  type CommonDonationRequestValidationMessages,
} from './create-donation-request.schema'

export interface EmergencyDonationRequestValidationMessages
  extends CommonDonationRequestValidationMessages {
  requiredUnitsRequired: string
  urgencyLevelRequired: string
  expiresAtRequired: string
  expiresAtFuture: string
}

const DEFAULT_MESSAGES: EmergencyDonationRequestValidationMessages = {
  recipientNameRequired: 'Recipient name is required.',
  bloodGroupRequired: 'Select a blood group.',
  districtRequired: 'Select a district.',
  upazilaRequired: 'Select an upazila.',
  hospitalNameRequired: 'Hospital name is required.',
  fullAddressRequired: 'Full address is required.',
  donationDateRequired: 'Required date is required.',
  donationTimeRequired: 'Required time is required.',
  contactInfoRequired: 'Contact information is required.',
  requestMessageRequired: 'Emergency description is required.',
  requiredUnitsRequired: 'Enter a positive number of required blood units.',
  urgencyLevelRequired: 'Select an urgency level.',
  expiresAtRequired: 'Expiration date and time is required.',
  expiresAtFuture: 'Expiration date and time must be in the future.',
}

export function getEmergencyDonationRequestSchema(
  messages: EmergencyDonationRequestValidationMessages = DEFAULT_MESSAGES
) {
  return getCommonDonationRequestSchema(messages).extend({
    requiredUnits: z.number({
      error: messages.requiredUnitsRequired,
    }).int().positive(messages.requiredUnitsRequired),
    urgencyLevel: z.enum(['urgent', 'critical'], {
      error: messages.urgencyLevelRequired,
    }),
    expiresAt: z
      .string()
      .min(1, messages.expiresAtRequired)
      .refine((value) => {
        const expirationTime = new Date(value).getTime()
        return !Number.isNaN(expirationTime) && expirationTime > Date.now()
      }, messages.expiresAtFuture),
  })
}

export type EmergencyDonationRequestFormValues = z.infer<
  ReturnType<typeof getEmergencyDonationRequestSchema>
>
