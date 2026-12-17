import { z } from 'zod'

import { emailSchema } from '@/features/auth/schemas/common.schema'

export const MAX_AVATAR_SIZE_BYTES = 2 * 1024 * 1024
export const ACCEPTED_AVATAR_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
] as const
export const ACCEPTED_AVATAR_EXTENSIONS = '.jpg,.jpeg,.png,.webp'

function formatFileSize(bytes: number) {
  return `${(bytes / (1024 * 1024)).toFixed(0)} MB`
}

export const avatarSchema = z
  .instanceof(File, { message: 'Please upload an avatar image.' })
  .nullable()
  .superRefine((file, ctx) => {
    if (!file) {
      ctx.addIssue({
        code: 'custom',
        message: 'Please upload an avatar image.',
      })
      return
    }

    const isAcceptedType = ACCEPTED_AVATAR_TYPES.includes(
      file.type as (typeof ACCEPTED_AVATAR_TYPES)[number]
    )

    if (!isAcceptedType) {
      ctx.addIssue({
        code: 'custom',
        message: 'Please choose a JPG, PNG, or WEBP image.',
      })
      return
    }

    if (file.size > MAX_AVATAR_SIZE_BYTES) {
      ctx.addIssue({
        code: 'custom',
        message: `Image size must be ${formatFileSize(MAX_AVATAR_SIZE_BYTES)} or less.`,
      })
    }
  })

export const registerSchema = z
  .object({
    name: z.string().trim().min(1, 'Full name is required.'),
    email: emailSchema,
    bloodGroup: z.string().min(1, 'Select your blood group.'),
    district: z.string().min(1, 'Select your district.'),
    upazila: z.string().min(1, 'Select your upazila.'),
    avatar: avatarSchema,
    password: z.string().superRefine((value, ctx) => {
      if (!value) {
        ctx.addIssue({ code: 'custom', message: 'Password is required.' })
      } else if (value.length < 8) {
        ctx.addIssue({
          code: 'custom',
          message: 'Password must be at least 8 characters.',
        })
      }
    }),
    confirmPassword: z.string().min(1, 'Please confirm your password.'),
  })
  .refine(
    (values) =>
      !values.confirmPassword || values.password === values.confirmPassword,
    {
      message: 'Passwords do not match.',
      path: ['confirmPassword'],
    }
  )

export type RegisterFormValues = z.infer<typeof registerSchema>
