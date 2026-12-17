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
  HeartPulse,
  ImagePlus,
  LoaderCircle,
  Lock,
  Mail,
  MapPin,
  ShieldCheck,
  Trash2,
  Upload,
  User,
} from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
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
    <Card className='w-full overflow-hidden border-border/70 bg-card/95 py-0 shadow-[0_1px_2px_color-mix(in_oklab,var(--foreground)_5%,transparent),0_20px_48px_-24px_color-mix(in_oklab,var(--foreground)_18%,transparent)]'>
      <CardHeader className='gap-4 border-b border-border/70 px-5 py-6 sm:px-7 sm:py-7'>
        <div className='flex items-start gap-4'>
          <div className='flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary ring-1 ring-primary/15'>
            <HeartPulse className='size-6' aria-hidden='true' />
          </div>
          <div className='min-w-0 space-y-1.5'>
            <p className='inline-flex items-center gap-2 font-heading text-xs font-medium tracking-[0.01em] text-muted-foreground'>
              <span
                className='size-1.5 rounded-full bg-primary'
                aria-hidden='true'
              />
              Donor registration
            </p>
            <CardTitle className='font-heading text-2xl leading-tight font-semibold tracking-[-0.02em] text-foreground sm:text-[2rem]'>
              Create your account
            </CardTitle>
            <CardDescription className='max-w-2xl text-sm leading-6 text-muted-foreground sm:text-[0.95rem]'>
              Join the community, make your donor profile visible when needed,
              and help people find the right blood support faster.
            </CardDescription>
          </div>
        </div>

        <div className='flex flex-wrap gap-2 text-xs text-muted-foreground'>
          <span className='inline-flex items-center gap-1.5 rounded-full border border-border/80 bg-background/70 px-3 py-1.5'>
            <ShieldCheck className='size-3.5 text-primary' aria-hidden='true' />
            Secure account setup
          </span>
          <span className='inline-flex items-center gap-1.5 rounded-full border border-border/80 bg-background/70 px-3 py-1.5'>
            <Droplet className='size-3.5 text-primary' aria-hidden='true' />8
            blood groups supported
          </span>
        </div>
      </CardHeader>

      <CardContent className='px-5 py-6 sm:px-7 sm:py-7'>
        <form className='space-y-6' onSubmit={handleSubmit} noValidate>
          <div className='grid gap-5 md:grid-cols-2'>
            <div className='space-y-2'>
              <Label htmlFor={`${formId}-name`} className='text-foreground'>
                Full name <span className='text-primary'>*</span>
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
                  placeholder='Enter your full name'
                  value={values.name}
                  onChange={(event) => setField('name', event.target.value)}
                  aria-invalid={Boolean(nameError)}
                  aria-describedby={
                    nameError ? `${formId}-name-error` : undefined
                  }
                  className='h-11 rounded-xl pl-10'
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

            <div className='space-y-2'>
              <Label htmlFor={`${formId}-email`} className='text-foreground'>
                Email address <span className='text-primary'>*</span>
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
                  placeholder='you@example.com'
                  value={values.email}
                  onChange={(event) => setField('email', event.target.value)}
                  aria-invalid={Boolean(emailError)}
                  aria-describedby={
                    emailError ? `${formId}-email-error` : undefined
                  }
                  className='h-11 rounded-xl pl-10'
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
          </div>
          <div className='space-y-2'>
            <div className='flex items-center justify-between gap-3'>
              <Label htmlFor={`${formId}-avatar`} className='text-foreground'>
                Avatar photo <span className='text-primary'>*</span>
              </Label>
              <span className='text-xs text-muted-foreground'>
                JPG, PNG or WEBP, up to 2 MB
              </span>
            </div>

            <div className='grid gap-4 sm:grid-cols-[auto_1fr] sm:items-start'>
              <div className='flex items-center gap-4 sm:flex-col sm:items-start sm:gap-3'>
                <div className='relative flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-border bg-muted/40 ring-1 ring-border/60'>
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
                    <div className='flex flex-col items-center gap-1 text-muted-foreground'>
                      <ImagePlus className='size-6' aria-hidden='true' />
                      <span className='text-[11px] font-medium'>Preview</span>
                    </div>
                  )}
                </div>

                {avatarFile ? (
                  <Button
                    type='button'
                    variant='outline'
                    size='sm'
                    onClick={clearAvatar}
                    className='h-9 rounded-lg border-border/80 bg-background px-3 text-muted-foreground hover:text-foreground'
                  >
                    <Trash2 className='size-4' aria-hidden='true' />
                    Remove
                  </Button>
                ) : null}
              </div>

              <div className='min-w-0 space-y-2'>
                <label
                  htmlFor={`${formId}-avatar`}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  className={cn(
                    'group flex min-h-24 cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border border-dashed px-4 py-5 text-center transition-colors outline-none focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50',
                    isDragging
                      ? 'border-primary bg-primary/5'
                      : 'border-border bg-muted/20 hover:border-primary/40 hover:bg-muted/40',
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
                  <div className='flex size-10 items-center justify-center rounded-xl bg-background text-primary ring-1 ring-border/70'>
                    <Upload className='size-4' aria-hidden='true' />
                  </div>
                  <div className='space-y-1'>
                    <p className='text-sm font-medium text-foreground'>
                      <span className='text-primary'>Click to upload</span> or
                      drag and drop
                    </p>
                    <p
                      id={`${formId}-avatar-help`}
                      className='text-xs leading-5 text-muted-foreground'
                    >
                      {avatarFile
                        ? `Selected: ${avatarFile.name}`
                        : 'A clear profile photo helps build trust in the donor community.'}
                    </p>
                  </div>
                </label>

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
            </div>
          </div>

          <div className='grid gap-5 md:grid-cols-2'>
            <div className='space-y-2'>
              <Label
                htmlFor={`${formId}-blood-group`}
                className='text-foreground'
              >
                Blood group <span className='text-primary'>*</span>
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
                      bloodGroupError
                        ? `${formId}-blood-group-error`
                        : undefined
                    }
                    className='h-11 w-full rounded-xl pl-9 text-sm'
                  >
                    <SelectValue placeholder='Select blood group' />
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

            <div className='space-y-2'>
              <Label htmlFor={`${formId}-district`} className='text-foreground'>
                District <span className='text-primary'>*</span>
              </Label>
              <div className='relative'>
                <MapPin
                  className='pointer-events-none absolute top-1/2 left-3 z-10 size-4 -translate-y-1/2 text-muted-foreground'
                  aria-hidden='true'
                />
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
                    className='h-11 w-full rounded-xl pl-9 text-sm'
                  >
                    <SelectValue placeholder='Select district' />
                  </SelectTrigger>
                  <SelectContent>
                    {BANGLADESH_DISTRICTS.map((district) => (
                      <SelectItem key={district.name} value={district.name}>
                        {district.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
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

            <div className='space-y-2 md:col-span-2 md:max-w-[calc(50%-0.625rem)]'>
              <Label htmlFor={`${formId}-upazila`} className='text-foreground'>
                Upazila <span className='text-primary'>*</span>
              </Label>
              <div className='relative'>
                <MapPin
                  className='pointer-events-none absolute top-1/2 left-3 z-10 size-4 -translate-y-1/2 text-muted-foreground'
                  aria-hidden='true'
                />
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
                    className='h-11 w-full rounded-xl pl-9 text-sm'
                  >
                    <SelectValue
                      placeholder={
                        values.district
                          ? 'Select upazila'
                          : 'Select district first'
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
              </div>
              {!values.district ? (
                <p
                  id={`${formId}-upazila-help`}
                  className='text-xs text-muted-foreground'
                >
                  Choose a district to see available upazilas.
                </p>
              ) : null}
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
          <div className='grid gap-5 md:grid-cols-2'>
            <div className='space-y-2'>
              <Label htmlFor={`${formId}-password`} className='text-foreground'>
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
                  placeholder='Create a password'
                  value={values.password}
                  onChange={(event) => setField('password', event.target.value)}
                  aria-invalid={Boolean(passwordError)}
                  aria-describedby={
                    passwordError ? `${formId}-password-error` : undefined
                  }
                  className='h-11 rounded-xl pr-11 pl-10'
                  required
                />
                <button
                  type='button'
                  onClick={() => setShowPassword((current) => !current)}
                  className='absolute top-1/2 right-2 inline-flex size-8 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                >
                  {showPassword ? (
                    <EyeOff className='size-4' aria-hidden='true' />
                  ) : (
                    <Eye className='size-4' aria-hidden='true' />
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

            <div className='space-y-2'>
              <Label
                htmlFor={`${formId}-confirm-password`}
                className='text-foreground'
              >
                Confirm password <span className='text-primary'>*</span>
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
                  placeholder='Re-enter your password'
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
                  className='h-11 rounded-xl pr-11 pl-10'
                  required
                />
                <button
                  type='button'
                  onClick={() => setShowConfirmPassword((current) => !current)}
                  className='absolute top-1/2 right-2 inline-flex size-8 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
                  aria-label={
                    showConfirmPassword
                      ? 'Hide confirm password'
                      : 'Show confirm password'
                  }
                  aria-pressed={showConfirmPassword}
                >
                  {showConfirmPassword ? (
                    <EyeOff className='size-4' aria-hidden='true' />
                  ) : (
                    <Eye className='size-4' aria-hidden='true' />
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
              ) : (
                <p className='text-xs text-muted-foreground'>
                  Use a password you can remember. You can update account
                  security later.
                </p>
              )}
            </div>
          </div>

          {submitMessage ? (
            <div
              className='rounded-xl border border-status-done-border bg-status-done-bg px-4 py-3 text-sm text-status-done-fg'
              role='status'
              aria-live='polite'
            >
              {submitMessage}
            </div>
          ) : null}

          <div className='space-y-4 border-t border-border/70 pt-5'>
            <Button
              type='submit'
              size='lg'
              disabled={isSubmitting}
              className='h-11 w-full rounded-xl text-sm font-semibold shadow-none sm:h-12'
            >
              {isSubmitting ? (
                <>
                  <LoaderCircle
                    className='size-4 animate-spin'
                    aria-hidden='true'
                  />
                  Creating account...
                </>
              ) : (
                'Create account'
              )}
            </Button>

            <p className='text-center text-sm text-muted-foreground'>
              Already have an account?{' '}
              <Link
                href='/login'
                className='font-medium text-primary underline-offset-4 transition-colors hover:text-primary/80 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2'
              >
                Log in
              </Link>
            </p>

            <p className='text-center text-xs leading-5 text-muted-foreground'>
              By creating an account, you agree to be contacted for
              donation-related coordination when you choose to help.
            </p>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
