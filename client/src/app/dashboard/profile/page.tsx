'use client'

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { toast } from 'sonner'
import {
  Camera,
  Droplet,
  LoaderCircle,
  MapPin,
  Pencil,
  Save,
  User,
  X,
} from 'lucide-react'

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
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
import RoleGuard from '@/components/auth/RoleGuard'
import { FormFieldError } from '@/features/auth/components/form-field-error'
import { BloodGroupLabel } from '@/components/shared/blood-group-label'
import { uploadRegistrationAvatar } from '@/features/auth/services/registration'
import { BANGLADESH_DISTRICTS } from '@shared/bangladesh-locations'
import { useDashboard } from '@/features/dashboards/components/dashboard-context'
import { AccountStatusBadge } from '@/features/dashboards/components/dashboard-shared'
import { ROLE_META } from '@/features/dashboards/nav-config'
import {
  ProfileApiError,
  updateOwnProfile,
} from '@/features/dashboards/services/profile'

const MAX_AVATAR_SIZE_BYTES = 2 * 1024 * 1024
const ACCEPTED_AVATAR_TYPES = ['image/jpeg', 'image/png', 'image/webp']

type ProfileField = 'name' | 'district' | 'upazila' | 'avatar'
type ProfileFieldErrors = Partial<Record<ProfileField, string>>

function ProfileManagementContent() {
  const { user, profile, role, isLoading, updateProfile } = useDashboard()
  const [isEditing, setIsEditing] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false)
  const submitStarted = useRef(false)
  const avatarInputRef = useRef<HTMLInputElement>(null)
  const [name, setName] = useState('')
  const [district, setDistrict] = useState('')
  const [upazila, setUpazila] = useState('')
  const [avatarFile, setAvatarFile] = useState<File | null>(null)
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<ProfileFieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)

  useEffect(() => {
    return () => {
      if (avatarPreview) URL.revokeObjectURL(avatarPreview)
    }
  }, [avatarPreview])

  if (isLoading || role === null) {
    return (
      <div role='status' className='flex min-h-[40vh] items-center justify-center'>
        <span className='flex items-center gap-3 text-sm text-muted-foreground'>
          <LoaderCircle className='size-5 animate-spin text-primary' aria-hidden='true' />
          Loading profile…
        </span>
      </div>
    )
  }

  const roleMeta = ROLE_META[role]
  const availableUpazilas =
    BANGLADESH_DISTRICTS.find((item) => item.name === district)?.upazilas ?? []
  const displayedAvatar = avatarPreview ?? profile.avatar

  function startEditing() {
    setName(profile.name ?? user?.name ?? '')
    setDistrict(profile.district ?? '')
    setUpazila(profile.upazila ?? '')
    setAvatarFile(null)
    setAvatarPreview(null)
    setFieldErrors({})
    setFormError(null)
    setIsEditing(true)
  }

  function cancelEditing() {
    if (submitStarted.current) return
    setIsEditing(false)
    setAvatarFile(null)
    setAvatarPreview(null)
    setFieldErrors({})
    setFormError(null)
  }

  function handleAvatarChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null
    setFieldErrors((current) => ({ ...current, avatar: undefined }))

    if (!file) {
      setAvatarFile(null)
      setAvatarPreview(null)
      return
    }

    if (!ACCEPTED_AVATAR_TYPES.includes(file.type)) {
      setFieldErrors((current) => ({
        ...current,
        avatar: 'Choose a JPG, PNG, or WEBP image.',
      }))
      event.target.value = ''
      return
    }

    if (file.size > MAX_AVATAR_SIZE_BYTES) {
      setFieldErrors((current) => ({
        ...current,
        avatar: 'Avatar image must be 2 MB or smaller.',
      }))
      event.target.value = ''
      return
    }

    setAvatarFile(file)
    setAvatarPreview(URL.createObjectURL(file))
  }

  function validateProfile(): ProfileFieldErrors {
    const errors: ProfileFieldErrors = {}

    if (!name.trim()) errors.name = 'Enter your name.'
    else if (name.trim().length > 120) {
      errors.name = 'Name must be 120 characters or fewer.'
    }

    if (!district) errors.district = 'Select your district.'
    if (!upazila) errors.upazila = 'Select your upazila.'
    else if (!availableUpazilas.includes(upazila)) {
      errors.upazila = 'Choose an upazila in the selected district.'
    }

    return errors
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitStarted.current) return
    const errors = validateProfile()
    setFieldErrors((current) => ({ ...current, ...errors }))
    setFormError(null)

    if (Object.values(errors).some(Boolean) || Object.values(fieldErrors).some(Boolean)) {
      return
    }

    submitStarted.current = true
    setIsSubmitting(true)

    try {
      setIsUploadingAvatar(Boolean(avatarFile))
      const avatar = avatarFile
        ? await uploadRegistrationAvatar(avatarFile)
        : (profile.avatar ?? null)

      const updatedProfile = await updateOwnProfile({
        name: name.trim(),
        avatar,
        district,
        upazila,
      })

      updateProfile(updatedProfile)
      setAvatarFile(null)
      setAvatarPreview(null)
      setIsEditing(false)
      toast.success('Profile updated successfully.')
    } catch (error) {
      const message =
        error instanceof ProfileApiError || error instanceof Error
          ? error.message
          : 'Profile could not be updated. Please try again.'
      setFormError(message)
      toast.error(message)
    } finally {
      setIsUploadingAvatar(false)
      submitStarted.current = false
      setIsSubmitting(false)
    }
  }

  return (
    <div className='space-y-6'>
      <div className='flex flex-col justify-between gap-4 sm:flex-row sm:items-center'>
        <div>
          <h1 className='font-heading text-2xl font-semibold tracking-tight text-foreground'>
            Profile
          </h1>
          <p className='mt-1 text-body-sm text-muted-foreground'>
            View and manage your personal blood donation profile information.
          </p>
        </div>

        {!isEditing && profile.status === 'active' && (
          <Button
            onClick={startEditing}
            className='h-10 gap-2 self-start rounded-lg px-4 text-sm font-medium transition-colors sm:h-11 sm:self-auto sm:px-5'
          >
            <Pencil className='size-4 shrink-0' aria-hidden='true' />
            Edit Profile
          </Button>
        )}
      </div>

      {profile.status !== 'active' && (
        <div role='alert' className='rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive'>
          Blocked accounts cannot update profile information.
        </div>
      )}

      <div className='grid grid-cols-1 gap-6 lg:grid-cols-12'>
        <Card className='border-border/80 bg-card shadow-none lg:col-span-4'>
          <CardContent className='flex flex-col items-center p-6 text-center'>
            <Avatar className='size-24 border-2 border-primary/25'>
              <AvatarImage src={displayedAvatar ?? undefined} alt='' />
              <AvatarFallback>
                <User className='size-10' aria-hidden='true' />
              </AvatarFallback>
            </Avatar>

            <h2 className='mt-4 font-heading text-xl font-semibold text-foreground'>
              {profile.name ?? user?.name ?? 'User'}
            </h2>
            <p className='mt-0.5 break-all text-sm text-muted-foreground'>
              {user?.email ?? 'No email available'}
            </p>

            <div className='mt-4 flex flex-wrap items-center justify-center gap-2'>
              <Badge variant='outline' className={roleMeta.badgeClassName}>
                {roleMeta.label}
              </Badge>
              <AccountStatusBadge status={profile.status} />
            </div>

            <div className='mt-6 w-full space-y-2.5 border-t border-border/60 pt-5 text-left text-sm'>
              <div className='flex items-center justify-between gap-3'>
                <span className='inline-flex shrink-0 items-center gap-1.5 text-muted-foreground'>
                  <Droplet className='size-4 text-primary' aria-hidden='true' />
                  Blood Group
                </span>
                <BloodGroupLabel
                  value={profile.bloodGroup}
                  className='font-heading font-semibold text-foreground'
                />
              </div>
              <div className='flex items-center justify-between gap-3'>
                <span className='inline-flex shrink-0 items-center gap-1.5 text-muted-foreground'>
                  <MapPin className='size-4' aria-hidden='true' />
                  Location
                </span>
                <span className='text-right font-medium text-foreground'>
                  {[profile.upazila, profile.district].filter(Boolean).join(', ') || 'Not set'}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        {!isEditing && (
          <Card className='border-border/80 bg-card shadow-none lg:col-span-8'>
            <CardHeader className='border-b border-border/60 pb-4'>
              <CardTitle className='font-heading text-lg font-semibold'>
                Account Details
              </CardTitle>
              <CardDescription>
                Email, role, and account status are managed by the system.
              </CardDescription>
            </CardHeader>
            <CardContent className='grid grid-cols-1 gap-5 pt-6 sm:grid-cols-2'>
              <div>
                <p className='text-sm text-muted-foreground'>Full Name</p>
                <p className='mt-1 font-medium'>
                  {profile.name ?? user?.name ?? 'Not set'}
                </p>
              </div>
              <div>
                <p className='text-sm text-muted-foreground'>Email Address</p>
                <p className='mt-1 break-all font-medium'>
                  {user?.email ?? 'Not set'}
                </p>
              </div>
              <div>
                <p className='text-sm text-muted-foreground'>Avatar</p>
                <p className='mt-1 break-all font-medium'>
                  {profile.avatar ?? 'No avatar set'}
                </p>
              </div>
              <div>
                <p className='text-sm text-muted-foreground'>District</p>
                <p className='mt-1 font-medium'>{profile.district ?? 'Not set'}</p>
              </div>
              <div>
                <p className='text-sm text-muted-foreground'>Upazila</p>
                <p className='mt-1 font-medium'>{profile.upazila ?? 'Not set'}</p>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      <Dialog
        open={isEditing}
        onOpenChange={(open) => {
          if (!open && !submitStarted.current) cancelEditing()
        }}
      >
        <DialogContent
          className='min-w-0 max-h-[min(90dvh,48rem)] overflow-x-hidden overflow-y-auto p-5 sm:max-w-2xl sm:p-7'
          showCloseButton={!isSubmitting}
        >
          <DialogHeader className='pr-8'>
            <DialogTitle className='font-heading text-xl font-semibold tracking-tight sm:text-2xl'>
              Edit Profile
            </DialogTitle>
            <DialogDescription className='max-w-prose leading-relaxed'>
              Update your personal details and where you are based.
            </DialogDescription>
          </DialogHeader>
          <Card className='min-w-0 w-full border-border/70 bg-card shadow-none'>
            <CardHeader className='border-b border-border/60 px-4 py-4 sm:px-5'>
              <CardTitle className='font-heading text-base font-semibold'>
                Personal information
              </CardTitle>
              <CardDescription className='text-sm leading-relaxed'>
                Your email address is read-only. Other details can be updated here.
              </CardDescription>
            </CardHeader>

          <CardContent className='min-w-0 px-4 pt-5 pb-4 sm:px-5 sm:pb-5'>
            <form onSubmit={handleSave} className='min-w-0 space-y-6' noValidate>
              <div className='grid min-w-0 grid-cols-1 gap-x-5 gap-y-5 sm:grid-cols-2'>
                <div className='min-w-0 space-y-2'>
                  <Label htmlFor='profile-name' className='text-sm font-medium'>Full Name</Label>
                  <Input
                    id='profile-name'
                    value={isEditing ? name : (profile.name ?? user?.name ?? '')}
                    onChange={(event) => {
                      setName(event.target.value)
                      setFieldErrors((current) => ({ ...current, name: undefined }))
                    }}
                    disabled={!isEditing || isSubmitting}
                    className='h-11 rounded-md transition-colors'
                    aria-invalid={Boolean(fieldErrors.name)}
                    aria-describedby={fieldErrors.name ? 'profile-name-error' : undefined}
                  />
                  <FormFieldError id='profile-name-error' message={fieldErrors.name} />
                </div>

                <div className='min-w-0 space-y-2'>
                  <Label htmlFor='profile-email' className='text-sm font-medium'>Email Address</Label>
                  <Input
                    id='profile-email'
                    value={user?.email ?? ''}
                    disabled
                    readOnly
                    className='h-11 rounded-md bg-muted/40 text-muted-foreground'
                  />
                  <p className='text-xs text-muted-foreground'>Email is read-only.</p>
                </div>

                <div className='min-w-0 space-y-2 sm:col-span-2'>
                  <Label htmlFor='profile-avatar' className='text-sm font-medium'>Profile photo</Label>
                  <div className='flex items-center gap-4 rounded-xl border border-border/70 bg-muted/20 p-4 transition-colors hover:border-primary/30'>
                    <div className='relative size-24 shrink-0'>
                      <Avatar className='size-24 border-2 border-primary/25 ring-4 ring-primary/5'>
                        <AvatarImage src={displayedAvatar ?? undefined} alt='' />
                        <AvatarFallback>
                          <User className='size-8' aria-hidden='true' />
                        </AvatarFallback>
                      </Avatar>
                      <button
                        type='button'
                        aria-label='Choose a profile photo'
                        aria-controls='profile-avatar'
                        onClick={() => avatarInputRef.current?.click()}
                        disabled={isSubmitting}
                        className='absolute right-0 bottom-0 flex size-10 cursor-pointer items-center justify-center rounded-full border-2 border-background bg-primary text-primary-foreground shadow-md transition-all duration-200 hover:scale-105 hover:bg-primary/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-60'
                      >
                        {isUploadingAvatar ? (
                          <LoaderCircle className='size-4 animate-spin' aria-hidden='true' />
                        ) : (
                          <Camera className='size-4' aria-hidden='true' />
                        )}
                      </button>
                    </div>
                    <div className='min-w-0 space-y-1.5'>
                      <p className='truncate text-sm font-semibold text-foreground'>
                        {avatarFile ? avatarFile.name : 'Profile photo'}
                      </p>
                      <p className='text-xs text-muted-foreground'>
                        JPG, PNG, or WEBP, up to 2 MB.
                      </p>
                      {isUploadingAvatar && (
                        <p role='status' className='text-xs text-primary'>
                          Uploading avatar...
                        </p>
                      )}
                    </div>
                  </div>
                  <Input
                    id='profile-avatar'
                    ref={avatarInputRef}
                    type='file'
                    accept='image/jpeg,image/png,image/webp'
                    onChange={handleAvatarChange}
                    disabled={isSubmitting}
                    className='sr-only'
                    aria-invalid={Boolean(fieldErrors.avatar)}
                    aria-describedby={fieldErrors.avatar ? 'profile-avatar-error' : undefined}
                  />
                  <FormFieldError id='profile-avatar-error' message={fieldErrors.avatar} />
                </div>

                <div className='grid min-w-0 grid-cols-2 gap-3 sm:col-span-2 sm:gap-5'>
                  <div className='min-w-0 space-y-2'>
                    <Label htmlFor='profile-district' className='text-sm font-medium'>District</Label>
                    {isEditing ? (
                      <Select
                        value={district}
                        onValueChange={(value) => {
                          setDistrict(value ?? '')
                          setUpazila('')
                          setFieldErrors((current) => ({
                            ...current,
                            district: undefined,
                            upazila: undefined,
                          }))
                        }}
                        disabled={isSubmitting}
                      >
                        <SelectTrigger
                          id='profile-district'
                          className='min-h-11 w-full min-w-0 rounded-md sm:min-h-10'
                          aria-invalid={Boolean(fieldErrors.district)}
                        >
                          <SelectValue placeholder='Select district' />
                        </SelectTrigger>
                        <SelectContent>
                          {BANGLADESH_DISTRICTS.map((item) => (
                            <SelectItem key={item.name} value={item.name}>
                              {item.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : (
                      <Input id='profile-district' value={profile.district ?? 'Not set'} disabled />
                    )}
                    <FormFieldError id='profile-district-error' message={fieldErrors.district} />
                  </div>

                  <div className='min-w-0 space-y-2'>
                    <Label htmlFor='profile-upazila' className='text-sm font-medium'>Upazila</Label>
                    {isEditing ? (
                      <Select
                        value={upazila}
                        onValueChange={(value) => {
                          setUpazila(value ?? '')
                          setFieldErrors((current) => ({ ...current, upazila: undefined }))
                        }}
                        disabled={!district || isSubmitting}
                      >
                        <SelectTrigger
                          id='profile-upazila'
                          className='min-h-11 w-full min-w-0 rounded-md sm:min-h-10'
                          aria-invalid={Boolean(fieldErrors.upazila)}
                        >
                          <SelectValue placeholder='Select upazila' />
                        </SelectTrigger>
                        <SelectContent>
                          {availableUpazilas.map((item) => (
                            <SelectItem key={item} value={item}>
                              {item}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : (
                      <Input id='profile-upazila' value={profile.upazila ?? 'Not set'} disabled />
                    )}
                    <FormFieldError id='profile-upazila-error' message={fieldErrors.upazila} />
                  </div>
                </div>
              </div>

              {formError && (
                <p role='alert' className='rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive'>
                  {formError}
                </p>
              )}

              {isEditing && (
                <div className='flex flex-col-reverse gap-3 border-t border-border/60 pt-5 sm:flex-row sm:justify-end'>
                  <Button
                    type='button'
                    variant='outline'
                    onClick={cancelEditing}
                    disabled={isSubmitting}
                    size='lg'
                    className='h-11 w-full gap-2 rounded-lg transition-colors sm:w-auto'
                  >
                    <X className='size-4' aria-hidden='true' />
                    Cancel
                  </Button>
                  <Button
                    type='submit'
                    size='lg'
                    className='h-11 w-full gap-2 rounded-lg shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md sm:w-auto'
                    disabled={isSubmitting}
                    aria-busy={isSubmitting}
                  >
                    {isSubmitting ? (
                      <LoaderCircle className='size-4 animate-spin' aria-hidden='true' />
                    ) : (
                      <Save className='size-4' aria-hidden='true' />
                    )}
                    Save Changes
                  </Button>
                </div>
              )}
            </form>
          </CardContent>
          </Card>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default function DashboardProfilePage() {
  return (
    <RoleGuard
      allowedRoles={['admin', 'donor', 'volunteer']}
      requireActiveRoles={['admin', 'donor', 'volunteer']}
    >
      <ProfileManagementContent />
    </RoleGuard>
  )
}
