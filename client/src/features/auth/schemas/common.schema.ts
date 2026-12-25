import { z } from 'zod'

export function createEmailSchema(messages: {
  required: string
  invalid: string
}) {
  return z
    .string()
    .trim()
    .min(1, messages.required)
    .pipe(z.email(messages.invalid))
}
