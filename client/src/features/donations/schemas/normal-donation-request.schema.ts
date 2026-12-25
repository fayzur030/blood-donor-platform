import {
  getCommonDonationRequestSchema,
  type CommonDonationRequestValidationMessages,
} from './create-donation-request.schema'

export function getNormalDonationRequestSchema(
  messages?: CommonDonationRequestValidationMessages
) {
  return getCommonDonationRequestSchema(messages)
}

export type NormalDonationRequestFormValues = z.infer<
  ReturnType<typeof getNormalDonationRequestSchema>
>
import type { z } from 'zod'

