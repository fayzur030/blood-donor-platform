import { z } from 'zod'

export const createDonationRequestSchema = z.object({
  recipientName: z.string().trim().min(1, 'Recipient name is required.'),
  bloodGroup: z.string().min(1, 'Select a blood group.'),
  district: z.string().min(1, 'Select a district.'),
  upazila: z.string().min(1, 'Select an upazila.'),
  hospitalName: z.string().trim().min(1, 'Hospital name is required.'),
  fullAddress: z.string().trim().min(1, 'Full address is required.'),
  donationDate: z.string().min(1, 'Donation date is required.'),
  donationTime: z.string().min(1, 'Donation time is required.'),
  requestMessage: z.string().trim().min(1, 'Request message is required.'),
})

export type CreateDonationRequestFormValues = z.infer<
  typeof createDonationRequestSchema
>
