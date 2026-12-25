import { z } from 'zod'

import { createEmailSchema } from '@/features/auth/schemas/common.schema'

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

export interface RegisterValidationMessages {
  emailRequired: string
  emailInvalid: string
  passwordRequired: string
  fullNameRequired: string
  bloodGroupRequired: string
  districtRequired: string
  upazilaRequired: string
  passwordMin: string
  confirmPasswordRequired: string
  passwordMismatch: string
  avatarRequired: string
  avatarType: string
  avatarSize: string
}

export function createAvatarSchema(
  messages: Pick<
    RegisterValidationMessages,
    'avatarRequired' | 'avatarType' | 'avatarSize'
  >
) {
  return z
    .instanceof(File, { message: messages.avatarRequired })
    .nullable()
    .superRefine((file, ctx) => {
      if (!file) {
        ctx.addIssue({
          code: 'custom',
          message: messages.avatarRequired,
        })
        return
      }

      const isAcceptedType = ACCEPTED_AVATAR_TYPES.includes(
        file.type as (typeof ACCEPTED_AVATAR_TYPES)[number]
      )

      if (!isAcceptedType) {
        ctx.addIssue({
          code: 'custom',
          message: messages.avatarType,
        })
        return
      }

      if (file.size > MAX_AVATAR_SIZE_BYTES) {
        ctx.addIssue({
          code: 'custom',
          message: messages.avatarSize.replace(
            '{max}',
            formatFileSize(MAX_AVATAR_SIZE_BYTES)
          ),
        })
      }
    })
}

export function createRegisterSchema(messages: RegisterValidationMessages) {
  return z
    .object({
      name: z.string().trim().min(1, messages.fullNameRequired),
      email: createEmailSchema({
        required: messages.emailRequired,
        invalid: messages.emailInvalid,
      }),
      bloodGroup: z.string().min(1, messages.bloodGroupRequired),
      district: z.string().min(1, messages.districtRequired),
      upazila: z.string().min(1, messages.upazilaRequired),
      avatar: createAvatarSchema(messages),
      password: z.string().superRefine((value, ctx) => {
        if (!value) {
          ctx.addIssue({
            code: 'custom',
            message: messages.passwordRequired,
          })
        } else if (value.length < 8) {
          ctx.addIssue({
            code: 'custom',
            message: messages.passwordMin,
          })
        }
      }),
      confirmPassword: z
        .string()
        .min(1, messages.confirmPasswordRequired),
    })
    .refine(
      (values) =>
        !values.confirmPassword || values.password === values.confirmPassword,
      {
        message: messages.passwordMismatch,
        path: ['confirmPassword'],
      }
    )
}

export type RegisterFormValues = z.infer<
  ReturnType<typeof createRegisterSchema>
>
