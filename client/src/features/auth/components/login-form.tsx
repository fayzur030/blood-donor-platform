'use client'

import { useMemo, useId, useState } from 'react'
import { useTranslations } from 'next-intl'
import { Link, useRouter } from '@/i18n/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Key, Mail } from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { AuthInput } from '@/features/auth/components/auth-input'
import { FormFieldError } from '@/features/auth/components/form-field-error'
import { PasswordInput } from '@/features/auth/components/password-input'
import { RoktoBondhuBrand } from '@/features/auth/components/rokto-bondhu-brand'
import {
  createLoginSchema,
  type LoginFormValues,
} from '@/features/auth/schemas/login.schema'
import { authClient } from '@/lib/auth-client'

interface LoginFormProps {
  redirectTo?: string
}

export function LoginForm({ redirectTo = '/' }: LoginFormProps) {
  const formId = useId()
  const t = useTranslations('Auth')
  const tFields = useTranslations('Forms.labels')
  const [rememberMe, setRememberMe] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const router = useRouter()
  const { refetch: refreshSession } = authClient.useSession()

  const loginSchema = useMemo(
    () =>
      createLoginSchema({
        emailRequired: t('validation.emailRequired'),
        emailInvalid: t('validation.emailInvalid'),
        passwordRequired: t('validation.passwordRequired'),
      }),
    [t]
  )

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  })

  const onSubmit = handleSubmit(async (values) => {
    setIsSubmitting(true)
    try {
      const result = await authClient.signIn.email({
        email: values.email,
        password: values.password,
        rememberMe,
      })

      if (result.error) {
        toast.error(result.error.message || t('errors.loginFailed'))
        return
      }
      await refreshSession()
      const session = await authClient.getSession()
      if (session.error || !session.data?.user) {
        toast.error(t('errors.sessionCheckFailed'))
        return
      }
      const name = session.data?.user?.name

      toast.success(
        name
          ? t('login.welcomeSuccessWithName', { name })
          : t('login.welcomeSuccess')
      )
      router.replace(redirectTo)
      router.refresh()
    } catch {
      toast.error(t('errors.loginFailed'))
    } finally {
      setIsSubmitting(false)
    }
  })

  return (
    <div className='w-full rounded-2xl border border-border/70 bg-card p-6 shadow-[0_10px_40px_-18px_color-mix(in_oklab,var(--foreground)_22%,transparent)] sm:p-9'>
      <div className='mb-6 flex justify-start'>
        <RoktoBondhuBrand />
      </div>

      <div>
        <h1 className='font-heading text-[1.9rem] leading-tight font-bold tracking-[-0.02em] text-foreground sm:text-[2.15rem]'>
          {t('login.title')}
        </h1>
        <p className='mt-1.5 text-[0.95rem] text-muted-foreground'>
          {t('login.subtitle')}
        </p>
      </div>

      <form className='mt-6 space-y-4' onSubmit={onSubmit} noValidate>
        <div className='space-y-1.5'>
          <Label
            htmlFor={`${formId}-email`}
            className='text-sm font-semibold text-foreground'
          >
            {tFields('email')}
          </Label>
          <AuthInput
            icon={Mail}
            id={`${formId}-email`}
            type='email'
            inputMode='email'
            autoComplete='email'
            spellCheck={false}
            placeholder={t('placeholders.email')}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={
              errors.email ? `${formId}-email-error` : undefined
            }
            {...register('email')}
          />
          <FormFieldError
            id={`${formId}-email-error`}
            message={errors.email?.message}
          />
        </div>

        <div className='space-y-1.5'>
          <Label
            htmlFor={`${formId}-password`}
            className='text-sm font-semibold text-foreground'
          >
            {tFields('password')}
          </Label>
          <PasswordInput
            icon={Key}
            id={`${formId}-password`}
            autoComplete='current-password'
            placeholder={t('placeholders.password')}
            aria-invalid={Boolean(errors.password)}
            aria-describedby={
              errors.password ? `${formId}-password-error` : undefined
            }
            {...register('password')}
          />
          <FormFieldError
            id={`${formId}-password-error`}
            message={errors.password?.message}
          />
        </div>

        <div className='flex flex-wrap items-center justify-between gap-x-3 gap-y-2'>
          <div className='flex items-center gap-2'>
            <Checkbox
              id={`${formId}-remember`}
              checked={rememberMe}
              onCheckedChange={(checked) => setRememberMe(checked)}
            />
            <Label
              htmlFor={`${formId}-remember`}
              className='text-sm font-normal text-muted-foreground'
            >
              {t('login.rememberMe')}
            </Label>
          </div>

          <Link
            href='/forgot-password'
            className='text-sm font-semibold text-primary underline-offset-4 transition-colors hover:text-primary/80 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2'
          >
            {t('login.forgotPassword')}
          </Link>
        </div>

        <div className='pt-1'>
          <Button
            type='submit'
            disabled={isSubmitting}
            className='h-12 w-full rounded-md text-base font-semibold shadow-none'
          >
            {isSubmitting ? t('login.submitLoading') : t('login.submit')}
          </Button>

          <p className='mt-5 text-center text-sm text-muted-foreground'>
            {t('login.noAccount')}{' '}
            <Link
              href='/register'
              className='font-semibold text-primary underline-offset-4 transition-colors hover:text-primary/80 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2'
            >
              {t('login.registerLink')}
            </Link>
          </p>
        </div>
      </form>
    </div>
  )
}
