'use client'

import Image from 'next/image'
import { useMemo } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { Link, useRouter } from '@/i18n/navigation'
import {
  type ChangeEvent,
  type DragEvent,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import {
  Droplet,
  ImagePlus,
  LoaderCircle,
  Lock,
  Mail,
  Trash2,
  Upload,
  User,
} from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { cn } from '@/lib/utils'
import { AuthInput } from '@/features/auth/components/auth-input'
import { FormFieldError } from '@/features/auth/components/form-field-error'
import {
  registerAccount,
  uploadRegistrationAvatar,
} from '@/features/auth/services/registration'
import { PasswordInput } from '@/features/auth/components/password-input'
import {
  BANGLADESH_DISTRICTS,
  BLOOD_GROUPS,
} from '@shared/bangladesh-locations'
import {
  getDistrictDisplayName,
  getUpazilaDisplayName,
} from '@/features/auth/data/bangladesh-locations-bn'
import {
  ACCEPTED_AVATAR_EXTENSIONS,
  createAvatarSchema,
  createRegisterSchema,
  type RegisterFormValues,
} from '@/features/auth/schemas/register.schema'
import type { AppLocale } from '@/i18n/routing'
import { RoktoBondhuBrand } from './rokto-bondhu-brand'

export function RegisterForm() {
  const router = useRouter()
  const formId = useId()
  const locale = useLocale() as AppLocale
  const t = useTranslations('Auth')
  const tFields = useTranslations('Forms.labels')
  const avatarInputRef = useRef<HTMLInputElement>(null)

  const [avatarPreview, setAvatarPreview] = useState<string | null>(null)
  const [isDragging, setIsDragging] = useState(false)

  const avatarSchema = useMemo(
    () =>
      createAvatarSchema({
        avatarRequired: t('validation.avatarRequired'),
        avatarType: t('validation.avatarType'),
        avatarSize: t.raw('validation.avatarSize') as string,
      }),
    [t]
  )

  const registerSchema = useMemo(
    () =>
      createRegisterSchema({
        emailRequired: t('validation.emailRequired'),
        emailInvalid: t('validation.emailInvalid'),
        passwordRequired: t('validation.passwordRequired'),
        fullNameRequired: t('validation.fullNameRequired'),
        bloodGroupRequired: t('validation.bloodGroupRequired'),
        districtRequired: t('validation.districtRequired'),
        upazilaRequired: t('validation.upazilaRequired'),
        passwordMin: t('validation.passwordMin'),
        confirmPasswordRequired: t('validation.confirmPasswordRequired'),
        passwordMismatch: t('validation.passwordMismatch'),
        avatarRequired: t('validation.avatarRequired'),
        avatarType: t('validation.avatarType'),
        avatarSize: t.raw('validation.avatarSize') as string,
      }),
    [t]
  )

  const {
    register,
    control,
    handleSubmit,
    setValue,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: '',
      email: '',
      bloodGroup: '',
      district: '',
      upazila: '',
      avatar: null,
      password: '',
      confirmPassword: '',
    },
  })

  const district = useWatch({ control, name: 'district' })
  const avatarFile = useWatch({ control, name: 'avatar' })
  const upazilaOptions =
    BANGLADESH_DISTRICTS.find((item) => item.name === district)?.upazilas ?? []
  const avatarError = errors.avatar?.message

  useEffect(() => {
    return () => {
      if (avatarPreview) URL.revokeObjectURL(avatarPreview)
    }
  }, [avatarPreview])

  function handleAvatarFile(file: File | null) {
    if (!file) return

    const result = avatarSchema.safeParse(file)

    if (!result.success) {
      setAvatarPreview(null)
      setValue('avatar', file, { shouldValidate: false })
      setError('avatar', {
        type: 'manual',
        message: result.error.issues[0]?.message,
      })
      if (avatarInputRef.current) avatarInputRef.current.value = ''
      return
    }

    setAvatarPreview(URL.createObjectURL(file))
    setValue('avatar', file, { shouldValidate: false })
    clearErrors('avatar')
  }

  function handleAvatarInputChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null
    handleAvatarFile(file)
  }

  function handleDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault()
    setIsDragging(false)
    const file = event.dataTransfer.files?.[0] ?? null
    handleAvatarFile(file)
  }

  function handleDragOver(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault()
    setIsDragging(true)
  }

  function handleDragLeave(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault()
    setIsDragging(false)
  }

  function clearAvatar() {
    setAvatarPreview(null)
    setValue('avatar', null, { shouldValidate: false })
    clearErrors('avatar')
    if (avatarInputRef.current) avatarInputRef.current.value = ''
  }

  const onSubmit = handleSubmit(async (values) => {
    try {
      const avatar = await uploadRegistrationAvatar(values.avatar as File)
      await registerAccount({
        name: values.name,
        email: values.email,
        password: values.password,
        avatar,
        bloodGroup: values.bloodGroup,
        district: values.district,
        upazila: values.upazila,
      })

      toast.success(t('register.success'))
      router.replace('/')
    } catch (error) {
      const message =
        error instanceof Error ? error.message : t('register.failure')
      toast.error(message)
    }
  })
  return (
    <div>
      <div className='w-full rounded-2xl border border-border/70 bg-card p-5 shadow-[0_10px_40px_-18px_color-mix(in_oklab,var(--foreground)_22%,transparent)] sm:p-9'>
        <div className='mb-6 flex justify-start'>
          <RoktoBondhuBrand />
        </div>
        <div>
          <h1 className='font-heading text-[1.9rem] leading-tight font-bold tracking-[-0.02em] text-foreground sm:text-[2.15rem]'>
            {t('register.title')}
          </h1>
          <p className='mt-1.5 text-[0.95rem] text-muted-foreground'>
            {t('register.subtitle')}
          </p>
        </div>

        <form className='mt-6 space-y-4' onSubmit={onSubmit} noValidate>
          <div className='space-y-1.5'>
            <Label
              htmlFor={`${formId}-name`}
              className='text-sm font-semibold text-foreground'
            >
              {tFields('fullName')} <span className='text-primary'>*</span>
            </Label>
            <AuthInput
              icon={User}
              id={`${formId}-name`}
              type='text'
              autoComplete='name'
              placeholder={t('placeholders.fullName')}
              aria-invalid={Boolean(errors.name)}
              aria-describedby={
                errors.name ? `${formId}-name-error` : undefined
              }
              required
              {...register('name')}
            />
            <FormFieldError
              id={`${formId}-name-error`}
              message={errors.name?.message}
            />
          </div>

          <div className='space-y-1.5'>
            <Label
              htmlFor={`${formId}-email`}
              className='text-sm font-semibold text-foreground'
            >
              {tFields('email')} <span className='text-primary'>*</span>
            </Label>
            <AuthInput
              icon={Mail}
              id={`${formId}-email`}
              type='email'
              inputMode='email'
              autoComplete='email'
              spellCheck={false}
              placeholder={t('placeholders.emailAddress')}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={
                errors.email ? `${formId}-email-error` : undefined
              }
              required
              {...register('email')}
            />
            <FormFieldError
              id={`${formId}-email-error`}
              message={errors.email?.message}
            />
          </div>

          <div className='space-y-1.5'>
            <Label
              htmlFor={`${formId}-blood-group`}
              className='text-sm font-semibold text-foreground'
            >
              {tFields('bloodGroup')} <span className='text-primary'>*</span>
            </Label>
            <Controller
              control={control}
              name='bloodGroup'
              render={({ field, fieldState }) => (
                <>
                  <div className='relative'>
                    <Droplet
                      className='pointer-events-none absolute top-1/2 left-3 z-10 size-4 -translate-y-1/2 text-muted-foreground'
                      aria-hidden='true'
                    />
                    <Select
                      value={field.value}
                      onValueChange={(value) => {
                        field.onChange(value ?? '')
                      }}
                    >
                      <SelectTrigger
                        id={`${formId}-blood-group`}
                        aria-invalid={Boolean(fieldState.error)}
                        aria-describedby={
                          fieldState.error
                            ? `${formId}-blood-group-error`
                            : undefined
                        }
                        className='h-11 w-full rounded-md pl-9 text-[0.95rem] py-5'
                      >
                        <SelectValue placeholder={t('placeholders.bloodGroup')} />
                      </SelectTrigger>
                      <SelectContent>
                        {BLOOD_GROUPS.map((group) => (
                          <SelectItem key={group} value={group}>
                            {group}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <FormFieldError
                    id={`${formId}-blood-group-error`}
                    message={fieldState.error?.message}
                  />
                </>
              )}
            />
          </div>

          <div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
            <div className='space-y-1.5'>
              <Label
                htmlFor={`${formId}-district`}
                className='text-sm font-semibold text-foreground'
              >
                {tFields('district')} <span className='text-primary'>*</span>
              </Label>
              <Controller
                control={control}
                name='district'
                render={({ field, fieldState }) => (
                  <>
                    <Select
                      value={field.value}
                      onValueChange={(value) => {
                        field.onChange(value ?? '')
                        setValue('upazila', '', { shouldValidate: false })
                        clearErrors('upazila')
                      }}
                    >
                      <SelectTrigger
                        id={`${formId}-district`}
                        aria-invalid={Boolean(fieldState.error)}
                        aria-describedby={
                          fieldState.error
                            ? `${formId}-district-error`
                            : undefined
                        }
                        className='h-11 w-full rounded-md text-[0.95rem] py-5'
                      >
                        <SelectValue placeholder={t('placeholders.district')} />
                      </SelectTrigger>
                      <SelectContent>
                        {BANGLADESH_DISTRICTS.map((item) => (
                          <SelectItem key={item.name} value={item.name}>
                            {getDistrictDisplayName(item.name, locale)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormFieldError
                      id={`${formId}-district-error`}
                      message={fieldState.error?.message}
                    />
                  </>
                )}
              />
            </div>

            <div className='space-y-1.5'>
              <Label
                htmlFor={`${formId}-upazila`}
                className='text-sm font-semibold text-foreground'
              >
                {tFields('upazila')} <span className='text-primary'>*</span>
              </Label>
              <Controller
                control={control}
                name='upazila'
                render={({ field, fieldState }) => (
                  <>
                    <Select
                      value={field.value}
                      onValueChange={(value) => {
                        field.onChange(value ?? '')
                      }}
                      disabled={!district}
                    >
                      <SelectTrigger
                        id={`${formId}-upazila`}
                        aria-invalid={Boolean(fieldState.error)}
                        aria-describedby={
                          fieldState.error
                            ? `${formId}-upazila-error`
                            : undefined
                        }
                        className='h-11 w-full rounded-md text-[0.95rem] py-5'
                      >
                        <SelectValue placeholder={t('placeholders.upazila')} />
                      </SelectTrigger>
                      <SelectContent>
                        {upazilaOptions.map((upazila) => (
                          <SelectItem key={upazila} value={upazila}>
                            {getUpazilaDisplayName(upazila, locale)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormFieldError
                      id={`${formId}-upazila-error`}
                      message={fieldState.error?.message}
                    />
                  </>
                )}
              />
            </div>
          </div>

          <div className='space-y-1.5'>
            <div className='flex items-stretch gap-3'>
              <div className='relative flex size-24 shrink-0 flex-col items-center justify-center overflow-hidden rounded-xl border border-border bg-muted/30'>
                {avatarPreview ? (
                  <Image
                    src={avatarPreview}
                    alt={t('registerAvatar.previewAlt')}
                    fill
                    unoptimized
                    className='object-cover'
                    sizes='96px'
                  />
                ) : (
                  <div className='flex flex-col items-center gap-1.5 text-muted-foreground'>
                    <ImagePlus className='size-6' aria-hidden='true' />
                    <span className='text-[0.7rem] font-medium'>
                      {t('registerAvatar.preview')}
                    </span>
                  </div>
                )}
              </div>

              <div className='min-w-0 flex-1 space-y-1.5'>
                <label
                  htmlFor={`${formId}-avatar`}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  className={cn(
                    'group flex min-h-24 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed px-3 py-3 text-center transition-colors outline-none focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50',
                    isDragging
                      ? 'border-primary bg-primary/5'
                      : 'border-border bg-muted/10 hover:border-primary/40 hover:bg-muted/30',
                    avatarError && 'border-destructive/60 bg-destructive/5'
                  )}
                >
                  <input
                    ref={avatarInputRef}
                    id={`${formId}-avatar`}
                    name='avatar'
                    type='file'
                    accept={ACCEPTED_AVATAR_EXTENSIONS}
                    onChange={handleAvatarInputChange}
                    className='sr-only'
                    aria-invalid={Boolean(avatarError)}
                    aria-describedby={
                      avatarError ? `${formId}-avatar-error` : undefined
                    }
                  />
                  <span className='flex size-9 items-center justify-center rounded-full border border-border bg-background text-muted-foreground group-hover:text-primary'>
                    <Upload className='size-4' aria-hidden='true' />
                  </span>
                  <span className='text-[0.8rem] leading-5'>
                    <span className='font-medium text-primary'>
                      {t('registerAvatar.clickToUpload')}
                    </span>{' '}
                    <span className='text-muted-foreground'>
                      {t('registerAvatar.orDragAndDrop')}
                    </span>
                  </span>
                </label>

                {avatarFile && avatarPreview ? (
                  <div className='flex items-center justify-between gap-2'>
                    <span className='min-w-0 truncate text-xs text-muted-foreground'>
                      {avatarFile.name}
                    </span>
                    <Button
                      type='button'
                      variant='ghost'
                      size='sm'
                      onClick={clearAvatar}
                      className='h-7 shrink-0 rounded-md px-2 text-xs text-muted-foreground hover:text-destructive'
                    >
                      <Trash2 className='size-3.5' aria-hidden='true' />
                      {t('registerAvatar.remove')}
                    </Button>
                  </div>
                ) : null}
              </div>
            </div>

            <FormFieldError
              id={`${formId}-avatar-error`}
              message={avatarError}
            />
          </div>

          <div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
            <div className='space-y-1.5'>
              <Label
                htmlFor={`${formId}-password`}
                className='text-sm font-semibold text-foreground'
              >
                {tFields('password')} <span className='text-primary'>*</span>
              </Label>
              <PasswordInput
                icon={Lock}
                id={`${formId}-password`}
                autoComplete='new-password'
                placeholder={t('placeholders.passwordCreate')}
                aria-invalid={Boolean(errors.password)}
                aria-describedby={
                  errors.password ? `${formId}-password-error` : undefined
                }
                required
                {...register('password')}
              />
              <FormFieldError
                id={`${formId}-password-error`}
                message={errors.password?.message}
              />
            </div>

            <div className='space-y-1.5'>
              <Label
                htmlFor={`${formId}-confirm-password`}
                className='text-sm font-semibold text-foreground'
              >
                {tFields('confirmPassword')}{' '}
                <span className='text-primary'>*</span>
              </Label>
              <PasswordInput
                icon={Lock}
                id={`${formId}-confirm-password`}
                toggleFieldLabel='confirmPassword'
                autoComplete='new-password'
                placeholder={t('placeholders.confirmPassword')}
                aria-invalid={Boolean(errors.confirmPassword)}
                aria-describedby={
                  errors.confirmPassword
                    ? `${formId}-confirm-password-error`
                    : undefined
                }
                required
                {...register('confirmPassword', { deps: ['password'] })}
              />
              <FormFieldError
                id={`${formId}-confirm-password-error`}
                message={errors.confirmPassword?.message}
              />
            </div>
          </div>

          <div className='pt-1'>
            <Button
              type='submit'
              disabled={isSubmitting}
              className='h-12 w-full rounded-md text-base font-semibold shadow-none'
            >
              {isSubmitting ? (
                <>
                  <LoaderCircle
                    className='size-4 animate-spin'
                    aria-hidden='true'
                  />
                  {t('register.submitLoading')}
                </>
              ) : (
                t('register.submit')
              )}
            </Button>

            <p className='mt-5 text-center text-sm text-muted-foreground'>
              {t('register.alreadyHaveAccount')}{' '}
              <Link
                href='/login'
                className='font-semibold text-primary underline-offset-4 transition-colors hover:text-primary/80 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2'
              >
                {t('register.loginLink')}
              </Link>
            </p>
          </div>
        </form>
      </div>
    </div>
  )
}
