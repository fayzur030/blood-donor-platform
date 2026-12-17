import { z } from 'zod'

export const emailSchema = z
  .string()
  .trim()
  .min(1, 'Email address is required.')
  .pipe(z.email('Enter a valid email address.'))
