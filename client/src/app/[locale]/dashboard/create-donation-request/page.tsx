'use client'

import { useMemo } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { useRouter } from '@/i18n/navigation'
import { zodResolver } from '@hookform/resolvers/zod'
import { LoaderCircle, PlusCircle, ShieldAlert } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { toast } from 'sonner'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import RoleGuard from '@/components/auth/RoleGuard'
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
import { FormFieldError } from '@/features/auth/components/form-field-error'
import {
  getDistrictDisplayName,
  getUpazilaDisplayName,
} from '@/features/auth/data/bangladesh-locations-bn'
import { resolveAppLocale } from '@/i18n/locales'
import {
  BANGLADESH_DISTRICTS,
  BLOOD_GROUPS,
} from '@shared/bangladesh-locations'
import { formatBloodGroup, getBloodGroupAccessibleLabel } from '@/lib/blood-groups'
import { useDashboard } from '@/features/dashboards/components/dashboard-context'
import { AccountStatusBadge } from '@/features/dashboards/components/dashboard-shared'
import { ROLE_META } from '@/features/dashboards/nav-config'
import {
  getCreateDonationRequestSchema,
  type CreateDonationRequestFormValues,
} from '@/features/donations/schemas/create-donation-request.schema'
import {
  createDonationRequest,
  DonationRequestApiError,
} from '@/features/donations/services/donations'

function BlockedAccountNotice() {
  const t = useTranslations('DonationRequestForm')

  return (
    <Card
      role='alert'
      className='home-reveal overflow-hidden border border-status-blocked-border bg-status-blocked-bg shadow-sm'
    >
      <CardContent className='flex flex-col gap-4 p-5 sm:flex-row sm:items-start sm:p-6'>
        <span
          className='flex size-11 shrink-0 items-center justify-center rounded-full border border-status-blocked-border bg-background/80 text-status-blocked-fg'
          aria-hidden='true'
        >
          <ShieldAlert className='size-5' strokeWidth={1.75} />
        </span>
        <div className='min-w-0'>
          <h2 className='font-heading text-lg font-semibold text-foreground'>
            {t('blockedTitle')}
          </h2>
          <p className='mt-1 text-sm leading-relaxed text-status-blocked-fg'>
            {t('blockedDescription')}
          </p>
        </div>
      </CardContent>
    </Card>
  )
}

function CreateDonationRequestContent() {
  const t = useTranslations('DonationRequestForm')
  const tRoles = useTranslations('Dashboard.roles')
  const locale = resolveAppLocale(useLocale())
  const { user, profile, role } = useDashboard()
  const router = useRouter()
  const roleMeta = role ? ROLE_META[role] : null
  const isBlocked = profile.status === 'blocked'

  const formSchema = useMemo(
    () =>
      getCreateDonationRequestSchema({
        recipientNameRequired: t('validation.recipientNameRequired'),
        bloodGroupRequired: t('validation.bloodGroupRequired'),
        districtRequired: t('validation.districtRequired'),
        upazilaRequired: t('validation.upazilaRequired'),
        hospitalNameRequired: t('validation.hospitalNameRequired'),
        fullAddressRequired: t('validation.fullAddressRequired'),
        donationDateRequired: t('validation.donationDateRequired'),
        donationTimeRequired: t('validation.donationTimeRequired'),
        requestMessageRequired: t('validation.requestMessageRequired'),
        requestTypeRequired: t('validation.requestTypeRequired'),
        urgencyLevelRequired: t('validation.urgencyLevelRequired'),
        expiresAtRequired: t('validation.expiresAtRequired'),
        expiresAtFuture: t('validation.expiresAtFuture'),
      }),
    [t]
  )

  const {
    register,
    control,
    handleSubmit,
    setValue,
    clearErrors,
    setError,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateDonationRequestFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      recipientName: '',
      bloodGroup: '',
      district: '',
      upazila: '',
      hospitalName: '',
      fullAddress: '',
      donationDate: '',
      donationTime: '',
      requestMessage: '',
      requestType: 'normal',
      urgencyLevel: 'normal',
      expiresAt: '',
    },
  })

  const district = useWatch({ control, name: 'district' })
  const requestType = useWatch({ control, name: 'requestType' })
  const availableUpazilas =
    BANGLADESH_DISTRICTS.find((d) => d.name === district)?.upazilas ?? []

  const onSubmit = handleSubmit(async (values) => {
    if (isBlocked) return

    try {
      await createDonationRequest(values)

      toast.success(t('createSuccess'))
      reset()
      if (role === 'admin') {
        router.push('/dashboard/all-blood-donation-request')
      }
    } catch (error) {
      if (error instanceof DonationRequestApiError) {
        if (error.fieldErrors) {
          for (const [field, message] of Object.entries(error.fieldErrors)) {
            if (field in values) {
              setError(field as keyof CreateDonationRequestFormValues, {
                type: 'server',
                message,
              })
            }
          }
        }
        toast.error(error.message)
        return
      }

      toast.error(t('createError'))
    }
  })

  return (
    <div className='space-y-6'>
      <div className='home-reveal rounded-2xl border border-border/70 bg-gradient-to-br from-primary/10 via-card to-card px-5 py-6 sm:px-7 sm:py-8'>
        <p className='mb-2 text-sm font-semibold text-primary'>{t('eyebrowNew')}</p>
        <h1 className='font-heading text-2xl font-semibold tracking-tight text-foreground'>
          {t('createTitle')}
        </h1>
        <p className='mt-2 max-w-2xl text-body-sm leading-relaxed text-muted-foreground'>
          {t('createDescription')}
        </p>
      </div>

      {isBlocked ? (
        <BlockedAccountNotice />
      ) : (
        <Card className='home-reveal overflow-hidden border-border/80 bg-card shadow-sm'>
          <CardHeader className='border-b border-border/60 bg-muted/20 pb-5'>
          <CardTitle className='font-heading text-lg font-semibold'>
            {t('infoTitle')}
          </CardTitle>
          <CardDescription>
            {t.rich('infoDescription', {
              required: t('required'),
              span: (chunks) => <span className='font-semibold text-primary'>{chunks}</span>,
            })}
          </CardDescription>
        </CardHeader>

        <CardContent className='pt-6'>
          <form onSubmit={onSubmit} className='space-y-7' noValidate>
            <section className='home-reveal space-y-4' aria-labelledby='requester-section-heading'>
              <div>
                <h2 id='requester-section-heading' className='font-heading text-base font-semibold text-foreground'>{t('requesterTitle')}</h2>
                <p className='mt-1 text-xs text-muted-foreground'>{t('requesterDescription')}</p>
              </div>
              <div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
              <div className='space-y-2'>
                <Label htmlFor='requester-name'>{t('requesterName')}</Label>
                <Input id='requester-name' value={user?.name ?? ''} disabled className='min-h-11 bg-muted/40 sm:min-h-10' />
              </div>

              <div className='space-y-2'>
                <Label htmlFor='requester-email'>{t('requesterEmail')}</Label>
                <Input
                  id='requester-email'
                  value={user?.email ?? ''}
                  disabled
                  className='min-h-11 bg-muted/40 sm:min-h-10'
                />
              </div>
              </div>
            </section>

            <section className='home-reveal space-y-4 border-t border-border/60 pt-6' aria-labelledby='patient-section-heading'>
              <div>
                <h2 id='patient-section-heading' className='font-heading text-base font-semibold text-foreground'>{t('patientTitle')}</h2>
                <p className='mt-1 text-xs text-muted-foreground'>{t('patientDescription')}</p>
              </div>
              <div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
              <div className='space-y-2'>
                <Label htmlFor='recipient-name' className='flex w-full items-center justify-between gap-2'>{t('recipientName')} <span className='text-[11px] font-medium text-primary'>{t('required')}</span></Label>
                <Input
                  id='recipient-name'
                  placeholder={t('recipientNamePlaceholder')}
                  aria-invalid={Boolean(errors.recipientName)}
                  aria-describedby={
                    errors.recipientName ? 'recipient-name-error' : undefined
                  }
                  disabled={isSubmitting}
                  required
                  className='min-h-11'
                  {...register('recipientName')}
                />
                <FormFieldError
                  id='recipient-name-error'
                  message={errors.recipientName?.message}
                />
              </div>

              <div className='space-y-2'>
                <Label htmlFor='req-blood-group' className='flex w-full items-center justify-between gap-2'>{t('bloodGroup')} <span className='text-[11px] font-medium text-primary'>{t('required')}</span></Label>
                <Controller
                  control={control}
                  name='bloodGroup'
                  render={({ field, fieldState }) => (
                    <>
                      <Select
                        value={field.value}
                        onValueChange={(val) => field.onChange(val ?? '')}
                        disabled={isSubmitting}
                      >
                        <SelectTrigger
                          id='req-blood-group'
                          className='min-h-11 w-full'
                          aria-invalid={Boolean(fieldState.error)}
                          aria-describedby={
                            fieldState.error
                              ? 'req-blood-group-error'
                              : undefined
                          }
                        >
                          <SelectValue placeholder={t('selectBloodGroup')} />
                        </SelectTrigger>
                        <SelectContent>
                          {BLOOD_GROUPS.map((bg) => (
                            <SelectItem key={bg} value={bg}>
                              <span aria-hidden='true'>{formatBloodGroup(bg)}</span>
                              <span className='sr-only'>{getBloodGroupAccessibleLabel(bg, locale)}</span>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormFieldError
                        id='req-blood-group-error'
                        message={fieldState.error?.message}
                      />
                    </>
                  )}
                />
              </div>
              </div>
            </section>

            <section className='home-reveal space-y-4 border-t border-border/60 pt-6' aria-labelledby='location-section-heading'>
              <div>
                <h2 id='location-section-heading' className='font-heading text-base font-semibold text-foreground'>{t('locationTitle')}</h2>
                <p className='mt-1 text-xs text-muted-foreground'>{t('locationDescription')}</p>
              </div>
              <div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
              <div className='space-y-2'>
                <Label htmlFor='req-district' className='flex w-full items-center justify-between gap-2'>{t('district')} <span className='text-[11px] font-medium text-primary'>{t('required')}</span></Label>
                <Controller
                  control={control}
                  name='district'
                  render={({ field, fieldState }) => (
                    <>
                      <Select
                        value={field.value}
                        onValueChange={(val) => {
                          field.onChange(val ?? '')
                          setValue('upazila', '', { shouldValidate: false })
                          clearErrors('upazila')
                        }}
                        disabled={isSubmitting}
                      >
                        <SelectTrigger
                          id='req-district'
                          className='min-h-11 w-full'
                          aria-invalid={Boolean(fieldState.error)}
                          aria-describedby={
                            fieldState.error ? 'req-district-error' : undefined
                          }
                        >
                          <SelectValue placeholder={t('selectDistrict')}>
                            {(val: string) =>
                              val ? getDistrictDisplayName(val, locale) : t('selectDistrict')
                            }
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          {BANGLADESH_DISTRICTS.map((d) => (
                            <SelectItem key={d.name} value={d.name}>
                              {getDistrictDisplayName(d.name, locale)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormFieldError
                        id='req-district-error'
                        message={fieldState.error?.message}
                      />
                    </>
                  )}
                />
              </div>

              <div className='space-y-2'>
                <Label htmlFor='req-upazila' className='flex w-full items-center justify-between gap-2'>{t('upazila')} <span className='text-[11px] font-medium text-primary'>{t('required')}</span></Label>
                <Controller
                  control={control}
                  name='upazila'
                  render={({ field, fieldState }) => (
                    <>
                      <Select
                        value={field.value}
                        onValueChange={(val) => field.onChange(val ?? '')}
                        disabled={!district || isSubmitting}
                      >
                        <SelectTrigger
                          id='req-upazila'
                          className='min-h-11 w-full'
                          aria-invalid={Boolean(fieldState.error)}
                          aria-describedby={
                            fieldState.error ? 'req-upazila-error' : undefined
                          }
                        >
                          <SelectValue placeholder={t('selectUpazila')}>
                            {(val: string) =>
                              val ? getUpazilaDisplayName(val, locale) : t('selectUpazila')
                            }
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          {availableUpazilas.map((u) => (
                            <SelectItem key={u} value={u}>
                              {getUpazilaDisplayName(u, locale)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormFieldError
                        id='req-upazila-error'
                        message={fieldState.error?.message}
                      />
                    </>
                  )}
                />
              </div>

              <div className='space-y-2'>
                <Label htmlFor='hospital-name' className='flex w-full items-center justify-between gap-2'>{t('hospitalName')} <span className='text-[11px] font-medium text-primary'>{t('required')}</span></Label>
                <Input
                  id='hospital-name'
                  placeholder={t('hospitalNamePlaceholder')}
                  aria-invalid={Boolean(errors.hospitalName)}
                  aria-describedby={
                    errors.hospitalName ? 'hospital-name-error' : undefined
                  }
                  disabled={isSubmitting}
                  required
                  className='min-h-11'
                  {...register('hospitalName')}
                />
                <FormFieldError
                  id='hospital-name-error'
                  message={errors.hospitalName?.message}
                />
              </div>

              <div className='space-y-2'>
                <Label htmlFor='full-address' className='flex w-full items-center justify-between gap-2'>{t('fullAddress')} <span className='text-[11px] font-medium text-primary'>{t('required')}</span></Label>
                <Input
                  id='full-address'
                  placeholder={t('fullAddressPlaceholder')}
                  aria-invalid={Boolean(errors.fullAddress)}
                  aria-describedby={
                    errors.fullAddress ? 'full-address-error' : undefined
                  }
                  disabled={isSubmitting}
                  required
                  className='min-h-11'
                  {...register('fullAddress')}
                />
                <FormFieldError
                  id='full-address-error'
                  message={errors.fullAddress?.message}
                />
              </div>
              </div>
            </section>

            <section className='home-reveal space-y-4 border-t border-border/60 pt-6' aria-labelledby='timing-section-heading'>
              <div>
                <h2 id='timing-section-heading' className='font-heading text-base font-semibold text-foreground'>{t('timingTitle')}</h2>
                <p className='mt-1 text-xs text-muted-foreground'>{t('timingDescription')}</p>
              </div>
              <div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
              <div className='space-y-2'>
                <Label htmlFor='request-type'>{t('requestType')}</Label>
                <Controller
                  control={control}
                  name='requestType'
                  render={({ field, fieldState }) => (
                    <>
                      <Select
                        value={field.value}
                        onValueChange={(val) => field.onChange(val ?? 'normal')}
                        disabled={isSubmitting}
                      >
                        <SelectTrigger
                          id='request-type'
                          className='min-h-11 w-full'
                          aria-invalid={Boolean(fieldState.error)}
                        >
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value='normal'>{t('requestTypeNormal')}</SelectItem>
                          <SelectItem value='emergency'>{t('requestTypeEmergency')}</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormFieldError
                        id='request-type-error'
                        message={fieldState.error?.message}
                      />
                    </>
                  )}
                />
              </div>

              {requestType === 'emergency' && (
                <div className='space-y-2'>
                  <Label htmlFor='urgency-level'>{t('urgencyLevel')}</Label>
                  <Controller
                    control={control}
                    name='urgencyLevel'
                    render={({ field, fieldState }) => (
                      <>
                        <Select
                          value={field.value}
                          onValueChange={(val) => field.onChange(val ?? 'normal')}
                          disabled={isSubmitting}
                        >
                          <SelectTrigger
                            id='urgency-level'
                            className='min-h-11 w-full'
                            aria-invalid={Boolean(fieldState.error)}
                          >
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value='normal'>{t('urgencyNormal')}</SelectItem>
                            <SelectItem value='urgent'>{t('urgencyUrgent')}</SelectItem>
                            <SelectItem value='critical'>{t('urgencyCritical')}</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormFieldError
                          id='urgency-level-error'
                          message={fieldState.error?.message}
                        />
                      </>
                    )}
                  />
                </div>
              )}

              {requestType === 'emergency' && (
                <div className='space-y-2'>
                  <Label htmlFor='expires-at'>{t('expiresAt')}</Label>
                  <Input
                    id='expires-at'
                    type='datetime-local'
                    aria-invalid={Boolean(errors.expiresAt)}
                    aria-describedby={
                      errors.expiresAt ? 'expires-at-error' : undefined
                    }
                    disabled={isSubmitting}
                    required
                    className='min-h-11'
                    {...register('expiresAt')}
                  />
                  <FormFieldError
                    id='expires-at-error'
                    message={errors.expiresAt?.message}
                  />
                </div>
              )}

              <div className='space-y-2'>
                <Label htmlFor='donation-date' className='flex w-full items-center justify-between gap-2'>{t('donationDate')} <span className='text-[11px] font-medium text-primary'>{t('required')}</span></Label>
                <Input
                  id='donation-date'
                  type='date'
                  aria-invalid={Boolean(errors.donationDate)}
                  aria-describedby={
                    errors.donationDate ? 'donation-date-error' : undefined
                  }
                  disabled={isSubmitting}
                  required
                  className='min-h-11'
                  {...register('donationDate')}
                />
                <FormFieldError
                  id='donation-date-error'
                  message={errors.donationDate?.message}
                />
              </div>

              <div className='space-y-2'>
                <Label htmlFor='donation-time' className='flex w-full items-center justify-between gap-2'>{t('donationTime')} <span className='text-[11px] font-medium text-primary'>{t('required')}</span></Label>
                <Input
                  id='donation-time'
                  type='time'
                  aria-invalid={Boolean(errors.donationTime)}
                  aria-describedby={
                    errors.donationTime ? 'donation-time-error' : undefined
                  }
                  disabled={isSubmitting}
                  required
                  className='min-h-11'
                  {...register('donationTime')}
                />
                <FormFieldError
                  id='donation-time-error'
                  message={errors.donationTime?.message}
                />
              </div>
              </div>
            </section>

            <section className='home-reveal space-y-4 border-t border-border/60 pt-6' aria-labelledby='message-section-heading'>
              <div>
                <h2 id='message-section-heading' className='font-heading text-base font-semibold text-foreground'>{t('messageTitle')}</h2>
                <p className='mt-1 text-xs text-muted-foreground'>{t('messageDescription')}</p>
              </div>
              <div className='space-y-2'>
                <Label htmlFor='request-message' className='flex w-full items-center justify-between gap-2'>{t('requestMessage')} <span className='text-[11px] font-medium text-primary'>{t('required')}</span></Label>
                <textarea
                  id='request-message'
                  rows={3}
                  placeholder={t('requestMessagePlaceholder')}
                  aria-invalid={Boolean(errors.requestMessage)}
                  aria-describedby={
                    errors.requestMessage ? 'request-message-error' : undefined
                  }
                  disabled={isSubmitting}
                  className='min-h-28 w-full rounded-md border border-input bg-background px-3 py-3 text-sm text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50'
                  required
                  {...register('requestMessage')}
                />
                <FormFieldError
                  id='request-message-error'
                  message={errors.requestMessage?.message}
                />
              </div>
            </section>

            <div className='home-reveal flex flex-col-reverse gap-3 border-t border-border/60 pt-5 sm:flex-row sm:items-center sm:justify-between'>
              <p className='text-xs text-muted-foreground'>{t('reviewNotice')}</p>
              <Button
                type='submit'
                size='lg'
                className='home-hover-button min-h-11 w-full gap-2 px-6 sm:w-auto'
                disabled={isSubmitting}
                aria-busy={isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <LoaderCircle
                      className='size-4 animate-spin'
                      aria-hidden='true'
                    />
                    {t('submitting')}
                  </>
                ) : (
                  <>
                    <PlusCircle className='size-4' aria-hidden='true' />
                    {t('submitRequest')}
                  </>
                )}
              </Button>
            </div>
          </form>

          <div className='home-reveal mt-5 border-t border-border/60 pt-4'>
            <h2 className='text-sm font-medium text-foreground'>
              {t('accountInfoTitle')}
            </h2>
            <dl className='mt-3 flex flex-wrap items-center gap-x-6 gap-y-3'>
              <div className='flex items-center gap-2'>
                <dt className='text-sm text-muted-foreground'>{t('role')}</dt>
                <dd>
                  {role && roleMeta && (
                    <Badge
                      variant='outline'
                      className={roleMeta.badgeClassName}
                    >
                      {tRoles(role)}
                    </Badge>
                  )}
                </dd>
              </div>
              <div className='flex items-center gap-2'>
                <dt className='text-sm text-muted-foreground'>
                  {t('accountStatus')}
                </dt>
                <dd>
                  <AccountStatusBadge status={profile.status} />
                </dd>
              </div>
            </dl>
          </div>
        </CardContent>
        </Card>
      )}
    </div>
  )
}

export default function CreateDonationRequestPage() {
  return (
    <RoleGuard allowedRoles={['admin', 'donor']}>
      <CreateDonationRequestContent />
    </RoleGuard>
  )
}
