'use client'

import Image from 'next/image'
import Link from 'next/link'
import {
  type ChangeEvent,
  type DragEvent,
  type FormEvent,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react'
import {
  Droplet,
  Eye,
  EyeOff,
  ImagePlus,
  LoaderCircle,
  Lock,
  Mail,
  Trash2,
  Upload,
  User,
} from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { cn } from '@/lib/utils'
import { RoktoBondhuLogo } from '@/components/shared/rokto-bondhu-logo'
import {
  BANGLADESH_DISTRICTS,
  BLOOD_GROUPS,
} from '@/features/auth/data/bangladesh-locations'

const MAX_AVATAR_SIZE_BYTES = 2 * 1024 * 1024
const ACCEPTED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const
const ACCEPTED_IMAGE_EXTENSIONS = '.jpg,.jpeg,.png,.webp'

type FormValues = {
  name: string
  email: string
  bloodGroup: string
  district: string
  upazila: string
  password: string
  confirmPassword: string
}

type FormErrors = Partial<Record<keyof FormValues | 'avatar', string>>

const INITIAL_VALUES: FormValues = {
  name: '',
  email: '',
  bloodGroup: '',
  district: '',
  upazila: '',
  password: '',
  confirmPassword: '',
}

function formatBytes(bytes: number) {
  return `${(bytes / (1024 * 1024)).toFixed(0)} MB`
}

function getPasswordMismatchMessage(password: string, confirmPassword: string) {
  if (!confirmPassword) return ''
  if (!password) return 'Enter a password first.'
  if (password !== confirmPassword) return 'Passwords do not match.'
  return ''
}

export function RegisterForm() {
  const formId = useId()
  const avatarInputRef = useRef<HTMLInputElement>(null)

  const [values, setValues] = useState<FormValues>(INITIAL_VALUES)
  const [avatarFile, setAvatarFile] = useState<File | null>(null)
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null)
  const [avatarError, setAvatarError] = useState('')
  const [errors, setErrors] = useState<FormErrors>({})
  const [isDragging, setIsDragging] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitMessage, setSubmitMessage] = useState('')

  useEffect(() => {
    return () => {
      if (avatarPreview) URL.revokeObjectURL(avatarPreview)
    }
  }, [avatarPreview])

  const upazilaOptions = useMemo(() => {
    const selectedDistrict = BANGLADESH_DISTRICTS.find(
      (district) => district.name === values.district
    )
    return selectedDistrict?.upazilas ?? []
  }, [values.district])

  const passwordMismatch = getPasswordMismatchMessage(
    values.password,
    values.confirmPassword
  )

  function setField<K extends keyof FormValues>(
    field: K,
    value: FormValues[K]
  ) {
    setValues((current) => ({ ...current, [field]: value }))
    setErrors((current) => {
      if (!current[field]) return current
      const next = { ...current }
      delete next[field]
      return next
    })
    setSubmitMessage('')
  }

  function handleDistrictChange(value: string | null) {
    const district = value ?? ''
    setValues((current) => ({
      ...current,
      district,
      upazila: '',
    }))
    setErrors((current) => {
      if (!current.district && !current.upazila) return current
      const next = { ...current }
      delete next.district
      delete next.upazila
      return next
    })
    setSubmitMessage('')
  }

  function handleUpazilaChange(value: string | null) {
    setField('upazila', value ?? '')
  }

  function handleBloodGroupChange(value: string | null) {
    setField('bloodGroup', value ?? '')
  }

  function clearAvatar() {
    if (avatarPreview) URL.revokeObjectURL(avatarPreview)
    setAvatarFile(null)
    setAvatarPreview(null)
    setAvatarError('')
    if (avatarInputRef.current) avatarInputRef.current.value = ''
  }

  function handleAvatarFile(file: File | null) {
    if (!file) return

    const isAcceptedType = ACCEPTED_IMAGE_TYPES.includes(
      file.type as (typeof ACCEPTED_IMAGE_TYPES)[number]
    )

    if (!isAcceptedType) {
      setAvatarFile(null)
      setAvatarPreview(null)
      setAvatarError('Please choose a JPG, PNG, or WEBP image.')
      if (avatarInputRef.current) avatarInputRef.current.value = ''
      return
    }

    if (file.size > MAX_AVATAR_SIZE_BYTES) {
      setAvatarFile(null)
      setAvatarPreview(null)
      setAvatarError(
        `Image size must be ${formatBytes(MAX_AVATAR_SIZE_BYTES)} or less.`
      )
      if (avatarInputRef.current) avatarInputRef.current.value = ''
      return
    }

    if (avatarPreview) URL.revokeObjectURL(avatarPreview)
    const nextPreview = URL.createObjectURL(file)
    setAvatarFile(file)
    setAvatarPreview(nextPreview)
    setAvatarError('')
    setErrors((current) => {
      if (!current.avatar) return current
      const next = { ...current }
      delete next.avatar
      return next
    })
    setSubmitMessage('')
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

  function validate() {
    const nextErrors: FormErrors = {}
    const name = values.name.trim()
    const email = values.email.trim()

    if (!name) nextErrors.name = 'Full name is required.'
    if (!email) nextErrors.email = 'Email address is required.'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      nextErrors.email = 'Enter a valid email address.'
    }

    if (!avatarFile) nextErrors.avatar = 'Please upload an avatar image.'
    if (!values.bloodGroup) nextErrors.bloodGroup = 'Select your blood group.'
    if (!values.district) nextErrors.district = 'Select your district.'
    if (!values.upazila) nextErrors.upazila = 'Select your upazila.'
    if (!values.password) nextErrors.password = 'Password is required.'
    if (!values.confirmPassword) {
      nextErrors.confirmPassword = 'Please confirm your password.'
    } else if (values.password !== values.confirmPassword) {
      nextErrors.confirmPassword = 'Passwords do not match.'
    }

    return nextErrors
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitMessage('')

    const nextErrors = validate()
    setErrors(nextErrors)

    if (Object.keys(nextErrors).length > 0) {
      return
    }

    setIsSubmitting(true)
    window.setTimeout(() => {
      setIsSubmitting(false)
      setSubmitMessage(
        'Registration form is ready. Account creation will be connected in a later phase.'
      )
    }, 700)
  }

  const nameError = errors.name
  const emailError = errors.email
  const bloodGroupError = errors.bloodGroup
  const districtError = errors.district
  const upazilaError = errors.upazila
  const passwordError = errors.password
  const confirmPasswordError = errors.confirmPassword ?? passwordMismatch

  return (
    <div>
      <div className='w-full rounded-2xl border border-border/70 bg-card p-5 shadow-[0_10px_40px_-18px_color-mix(in_oklab,var(--foreground)_22%,transparent)] sm:p-9'>
        <div className='mb-5 flex justify-start'>
          <RoktoBondhuLogo showTagline={false} iconSize={40} />
        </div>
        <div>
          <h1 className='font-heading text-[1.9rem] leading-tight font-bold tracking-[-0.02em] text-foreground sm:text-[2.15rem]'>
            Create an Account
          </h1>
          <p className='mt-1.5 text-[0.95rem] text-muted-foreground'>
            Join as a donor and save lives
          </p>
        </div>

        <form className='mt-6 space-y-4' onSubmit={handleSubmit} noValidate>
          <div className='space-y-1.5'>
            <Label
              htmlFor={`${formId}-name`}
              className='text-sm font-semibold text-foreground'
            >
              Full Name <span className='text-primary'>*</span>
            </Label>
            <div className='relative'>
              <User
                className='pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground'
                aria-hidden='true'
              />
              <Input
                id={`${formId}-name`}
                name='name'
                type='text'
                autoComplete='name'
                placeholder='Full Name'
                value={values.name}
                onChange={(event) => setField('name', event.target.value)}
                aria-invalid={Boolean(nameError)}
                aria-describedby={
                  nameError ? `${formId}-name-error` : undefined
                }
                className='h-11 rounded-lg pl-9 text-[0.95rem]'
                required
              />
            </div>
            {nameError ? (
              <p
                id={`${formId}-name-error`}
                className='text-sm text-destructive'
                role='alert'
              >
                {nameError}
              </p>
            ) : null}
          </div>

          <div className='space-y-1.5'>
            <Label
              htmlFor={`${formId}-email`}
              className='text-sm font-semibold text-foreground'
            >
              Email Address <span className='text-primary'>*</span>
            </Label>
            <div className='relative'>
              <Mail
                className='pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground'
                aria-hidden='true'
              />
              <Input
                id={`${formId}-email`}
                name='email'
                type='email'
                inputMode='email'
                autoComplete='email'
                spellCheck={false}
                placeholder='Email Address'
                value={values.email}
                onChange={(event) => setField('email', event.target.value)}
                aria-invalid={Boolean(emailError)}
                aria-describedby={
                  emailError ? `${formId}-email-error` : undefined
                }
                className='h-11 rounded-lg pl-9 text-[0.95rem]'
                required
              />
            </div>
            {emailError ? (
              <p
                id={`${formId}-email-error`}
                className='text-sm text-destructive'
                role='alert'
              >
                {emailError}
              </p>
            ) : null}
          </div>

          <div className='space-y-1.5'>
            <Label
              htmlFor={`${formId}-blood-group`}
              className='text-sm font-semibold text-foreground'
            >
              Blood Group <span className='text-primary'>*</span>
            </Label>
            <div className='relative'>
              <Droplet
                className='pointer-events-none absolute top-1/2 left-3 z-10 size-4 -translate-y-1/2 text-muted-foreground'
                aria-hidden='true'
              />
              <Select
                value={values.bloodGroup}
                onValueChange={handleBloodGroupChange}
              >
                <SelectTrigger
                  id={`${formId}-blood-group`}
                  aria-invalid={Boolean(bloodGroupError)}
                  aria-describedby={
                    bloodGroupError ? `${formId}-blood-group-error` : undefined
                  }
                  className='h-11 w-full rounded-lg pl-9 text-[0.95rem]'
                >
                  <SelectValue placeholder='Select Blood Group' />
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
            {bloodGroupError ? (
              <p
                id={`${formId}-blood-group-error`}
                className='text-sm text-destructive'
                role='alert'
              >
                {bloodGroupError}
              </p>
            ) : null}
          </div>

          <div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
            <div className='space-y-1.5'>
              <Label
                htmlFor={`${formId}-district`}
                className='text-sm font-semibold text-foreground'
              >
                District <span className='text-primary'>*</span>
              </Label>
              <Select
                value={values.district}
                onValueChange={handleDistrictChange}
              >
                <SelectTrigger
                  id={`${formId}-district`}
                  aria-invalid={Boolean(districtError)}
                  aria-describedby={
                    districtError ? `${formId}-district-error` : undefined
                  }
                  className='h-11 w-full rounded-lg text-[0.95rem]'
                >
                  <SelectValue placeholder='Select District' />
                </SelectTrigger>
                <SelectContent>
                  {BANGLADESH_DISTRICTS.map((district) => (
                    <SelectItem key={district.name} value={district.name}>
                      {district.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {districtError ? (
                <p
                  id={`${formId}-district-error`}
                  className='text-sm text-destructive'
                  role='alert'
                >
                  {districtError}
                </p>
              ) : null}
            </div>

            <div className='space-y-1.5'>
              <Label
                htmlFor={`${formId}-upazila`}
                className='text-sm font-semibold text-foreground'
              >
                Upazila <span className='text-primary'>*</span>
              </Label>
              <Select
                value={values.upazila}
                onValueChange={handleUpazilaChange}
                disabled={!values.district}
              >
                <SelectTrigger
                  id={`${formId}-upazila`}
                  aria-invalid={Boolean(upazilaError)}
                  aria-describedby={
                    upazilaError
                      ? `${formId}-upazila-error`
                      : !values.district
                        ? `${formId}-upazila-help`
                        : undefined
                  }
                  className='h-11 w-full rounded-lg text-[0.95rem]'
                >
                  <SelectValue
                    placeholder={
                      values.district ? 'Select Upazila' : 'Select Upazila'
                    }
                  />
                </SelectTrigger>
                <SelectContent>
                  {upazilaOptions.map((upazila) => (
                    <SelectItem key={upazila} value={upazila}>
                      {upazila}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {upazilaError ? (
                <p
                  id={`${formId}-upazila-error`}
                  className='text-sm text-destructive'
                  role='alert'
                >
                  {upazilaError}
                </p>
              ) : null}
            </div>
          </div>

          <div className='space-y-1.5'>
            <div className='flex flex-wrap items-center justify-between gap-1'>
              <Label
                htmlFor={`${formId}-avatar`}
                className='text-sm font-semibold text-foreground'
              >
                Avatar photo <span className='text-primary'>*</span>
              </Label>
              <span className='text-[0.7rem] text-muted-foreground'>
                JPG, PNG or WEBP, up to 2 MB
              </span>
            </div>

            <div className='flex items-stretch gap-3'>
              <div className='relative flex size-24 shrink-0 flex-col items-center justify-center overflow-hidden rounded-xl border border-border bg-muted/30'>
                {avatarPreview ? (
                  <Image
                    src={avatarPreview}
                    alt='Selected avatar preview'
                    fill
                    unoptimized
                    className='object-cover'
                    sizes='96px'
                  />
                ) : (
                  <div className='flex flex-col items-center gap-1.5 text-muted-foreground'>
                    <ImagePlus className='size-6' aria-hidden='true' />
                    <span className='text-[0.7rem] font-medium'>Preview</span>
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
                    (avatarError || errors.avatar) &&
                      'border-destructive/60 bg-destructive/5'
                  )}
                >
                  <input
                    ref={avatarInputRef}
                    id={`${formId}-avatar`}
                    name='avatar'
                    type='file'
                    accept={ACCEPTED_IMAGE_EXTENSIONS}
                    onChange={handleAvatarInputChange}
                    className='sr-only'
                    aria-invalid={Boolean(avatarError || errors.avatar)}
                    aria-describedby={
                      avatarError || errors.avatar
                        ? `${formId}-avatar-error`
                        : `${formId}-avatar-help`
                    }
                  />
                  <span className='flex size-9 items-center justify-center rounded-full border border-border bg-background text-muted-foreground group-hover:text-primary'>
                    <Upload className='size-4' aria-hidden='true' />
                  </span>
                  <span className='text-[0.8rem] leading-5'>
                    <span className='font-medium text-primary'>
                      Click to upload
                    </span>{' '}
                    <span className='text-muted-foreground'>
                      or drag and drop
                    </span>
                  </span>
                  <span
                    id={`${formId}-avatar-help`}
                    className='text-[0.7rem] leading-4 text-muted-foreground'
                  >
                    A clear profile photo helps build trust in the donor
                    community.
                  </span>
                </label>

                {avatarFile ? (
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
                      Remove
                    </Button>
                  </div>
                ) : null}
              </div>
            </div>

            {avatarError || errors.avatar ? (
              <p
                id={`${formId}-avatar-error`}
                className='text-sm text-destructive'
                role='alert'
              >
                {avatarError || errors.avatar}
              </p>
            ) : null}
          </div>

          <div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
            <div className='space-y-1.5'>
              <Label
                htmlFor={`${formId}-password`}
                className='text-sm font-semibold text-foreground'
              >
                Password <span className='text-primary'>*</span>
              </Label>
              <div className='relative'>
                <Lock
                  className='pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground'
                  aria-hidden='true'
                />
                <Input
                  id={`${formId}-password`}
                  name='password'
                  type={showPassword ? 'text' : 'password'}
                  autoComplete='new-password'
                  placeholder='Password'
                  value={values.password}
                  onChange={(event) => setField('password', event.target.value)}
                  aria-invalid={Boolean(passwordError)}
                  aria-describedby={
                    passwordError ? `${formId}-password-error` : undefined
                  }
                  className='h-11 rounded-lg pr-10 pl-9 text-[0.95rem]'
                  required
                />
                <button
                  type='button'
                  onClick={() => setShowPassword((current) => !current)}
                  className='absolute top-1/2 right-2 inline-flex size-8 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                >
                  {showPassword ? (
                    <Eye className='size-4' aria-hidden='true' />
                  ) : (
                    <EyeOff className='size-4' aria-hidden='true' />
                  )}
                </button>
              </div>
              {passwordError ? (
                <p
                  id={`${formId}-password-error`}
                  className='text-sm text-destructive'
                  role='alert'
                >
                  {passwordError}
                </p>
              ) : null}
            </div>

            <div className='space-y-1.5'>
              <Label
                htmlFor={`${formId}-confirm-password`}
                className='text-sm font-semibold text-foreground'
              >
                Confirm Password <span className='text-primary'>*</span>
              </Label>
              <div className='relative'>
                <Lock
                  className='pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground'
                  aria-hidden='true'
                />
                <Input
                  id={`${formId}-confirm-password`}
                  name='confirmPassword'
                  type={showConfirmPassword ? 'text' : 'password'}
                  autoComplete='new-password'
                  placeholder='Confirm Password'
                  value={values.confirmPassword}
                  onChange={(event) =>
                    setField('confirmPassword', event.target.value)
                  }
                  aria-invalid={Boolean(confirmPasswordError)}
                  aria-describedby={
                    confirmPasswordError
                      ? `${formId}-confirm-password-error`
                      : undefined
                  }
                  className='h-11 rounded-lg pr-10 pl-9 text-[0.95rem]'
                  required
                />
                <button
                  type='button'
                  onClick={() => setShowConfirmPassword((current) => !current)}
                  className='absolute top-1/2 right-2 inline-flex size-8 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
                  aria-label={
                    showConfirmPassword
                      ? 'Hide confirm password'
                      : 'Show confirm password'
                  }
                  aria-pressed={showConfirmPassword}
                >
                  {showConfirmPassword ? (
                    <Eye className='size-4' aria-hidden='true' />
                  ) : (
                    <EyeOff className='size-4' aria-hidden='true' />
                  )}
                </button>
              </div>
              {confirmPasswordError ? (
                <p
                  id={`${formId}-confirm-password-error`}
                  className='text-sm text-destructive'
                  role='alert'
                >
                  {confirmPasswordError}
                </p>
              ) : null}
            </div>
          </div>

          {submitMessage ? (
            <div
              className='rounded-lg border border-status-done-border bg-status-done-bg px-4 py-3 text-sm text-status-done-fg'
              role='status'
              aria-live='polite'
            >
              {submitMessage}
            </div>
          ) : null}

          <div className='pt-1'>
            <Button
              type='submit'
              disabled={isSubmitting}
              className='h-12 w-full rounded-lg text-base font-semibold shadow-none'
            >
              {isSubmitting ? (
                <>
                  <LoaderCircle
                    className='size-4 animate-spin'
                    aria-hidden='true'
                  />
                  Registering...
                </>
              ) : (
                'Register'
              )}
            </Button>

            <p className='mt-5 text-center text-sm text-muted-foreground'>
              Already have an account?{' '}
              <Link
                href='/login'
                className='font-semibold text-primary underline-offset-4 transition-colors hover:text-primary/80 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2'
              >
                Login
              </Link>
            </p>
          </div>
        </form>
      </div>
    </div>
  )
}
