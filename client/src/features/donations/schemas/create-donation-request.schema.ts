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
  })
}

export const createDonationRequestSchema = getCreateDonationRequestSchema()

export type CreateDonationRequestFormValues = z.infer<
  typeof createDonationRequestSchema
>
