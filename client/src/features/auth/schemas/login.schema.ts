import { z } from 'zod'

import { createEmailSchema } from '@/features/auth/schemas/common.schema'

export interface LoginValidationMessages {
  emailRequired: string
  emailInvalid: string
  passwordRequired: string
}

export function createLoginSchema(messages: LoginValidationMessages) {
  return z.object({
    email: createEmailSchema({
      required: messages.emailRequired,
      invalid: messages.emailInvalid,
    }),
    password: z.string().min(1, messages.passwordRequired),
  })
}

export type LoginFormValues = z.infer<ReturnType<typeof createLoginSchema>>
