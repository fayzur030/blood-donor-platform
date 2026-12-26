'use client'

import { useMemo } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { LoaderCircle, Save } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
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
import { HomepageMotion } from '@/components/home/homepage-motion'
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
import {
  getCreateDonationRequestSchema,
  type CreateDonationRequestFormValues,
} from '@/features/donations/schemas/create-donation-request.schema'
import {
  DonationRequestApiError,
  updateDonationRequest,
} from '@/features/donations/services/donations'
import type { DonationRequestRecord } from '@/types/donation'

interface EditDonationRequestDialogProps {
  request: DonationRequestRecord
  onClose: () => void
  onUpdated: () => void
}

function toFormValues(
  request: DonationRequestRecord,
): CreateDonationRequestFormValues {
  return {
    recipientName: request.recipientName,
    bloodGroup: request.bloodGroup,
    district: request.district,
    upazila: request.upazila,
    hospitalName: request.hospitalName,
    fullAddress: request.fullAddress,
    donationDate: request.donationDate.slice(0, 10),
    donationTime: request.donationTime,
    requestMessage: request.requestMessage,
    contactInfo: request.contactInfo ?? '',
    requiredUnits: request.requiredUnits,
    requestType: request.requestType ?? 'normal',
    urgencyLevel: request.urgencyLevel ?? 'normal',
    expiresAt: request.expiresAt ?? '',
  }
}

export function EditDonationRequestDialog({
  request,
  onClose,
  onUpdated,
}: EditDonationRequestDialogProps) {
  const t = useTranslations('DonationRequestForm')
  const tActions = useTranslations('Common.actions')
  const locale = resolveAppLocale(useLocale())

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
    formState: { errors, isSubmitting },
  } = useForm<CreateDonationRequestFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: toFormValues(request),
  })

  const district = useWatch({ control, name: 'district' })
  const availableUpazilas =
    BANGLADESH_DISTRICTS.find((d) => d.name === district)?.upazilas ?? []

  const onSubmit = handleSubmit(async (values) => {
    try {
      await updateDonationRequest(request.id, values)
      toast.success(t('updateSuccess'))
      onUpdated()
      onClose()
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

      toast.error(t('updateError'))
    }
  })

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !isSubmitting) onClose()
      }}
    >
      <DialogContent
        showCloseButton={false}
        className='max-h-[92vh] overflow-y-auto overflow-x-hidden p-0 sm:max-w-3xl'
      >
        <HomepageMotion>
        <form onSubmit={onSubmit} className='space-y-0' noValidate>
          <div className='home-reveal border-b border-border/70 bg-gradient-to-br from-primary/10 via-card to-card px-5 py-6 sm:px-7 sm:py-7'>
            <DialogHeader>
              <p className='text-sm font-semibold text-primary'>{t('eyebrowEdit')}</p>
              <DialogTitle className='font-heading text-xl font-semibold tracking-tight sm:text-2xl'>
                {t('editTitle')}
              </DialogTitle>
              <DialogDescription className='max-w-xl leading-relaxed'>
                {t.rich('editDescription', {
                  required: t('required'),
                  span: (chunks) => <span className='font-semibold text-primary'>{chunks}</span>,
                })}
              </DialogDescription>
            </DialogHeader>
          </div>

          <div className='space-y-7 px-5 py-6 sm:px-7'>
          <section className='home-reveal space-y-4' aria-labelledby='edit-requester-section-heading'>
            <div>
              <h2 id='edit-requester-section-heading' className='font-heading text-base font-semibold text-foreground'>{t('requesterTitle')}</h2>
              <p className='mt-1 text-xs text-muted-foreground'>{t('editRequesterDescription')}</p>
            </div>
            <div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
            <div className='space-y-2'>
              <Label htmlFor='edit-requester-name'>{t('requesterName')}</Label>
              <Input
                id='edit-requester-name'
                value={request.requesterName}
                disabled
                className='min-h-11 bg-muted/40 sm:min-h-10'
              />
            </div>

            <div className='space-y-2'>
              <Label htmlFor='edit-requester-email'>{t('requesterEmail')}</Label>
              <Input
                id='edit-requester-email'
                value={request.requesterEmail ?? ''}
                disabled
                className='min-h-11 bg-muted/40 sm:min-h-10'
              />
            </div>
            </div>
          </section>

          <section className='home-reveal space-y-4 border-t border-border/60 pt-6' aria-labelledby='edit-patient-section-heading'>
            <div>
              <h2 id='edit-patient-section-heading' className='font-heading text-base font-semibold text-foreground'>{t('patientTitle')}</h2>
              <p className='mt-1 text-xs text-muted-foreground'>{t('editPatientDescription')}</p>
            </div>
            <div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
            <div className='space-y-2'>
              <Label htmlFor='edit-recipient-name' className='flex w-full items-center justify-between gap-2'>{t('recipientName')} <span className='text-[11px] font-medium text-primary'>{t('required')}</span></Label>
              <Input
                id='edit-recipient-name'
                placeholder={t('recipientNamePlaceholder')}
                aria-invalid={Boolean(errors.recipientName)}
                aria-describedby={
                  errors.recipientName ? 'edit-recipient-name-error' : undefined
                }
                disabled={isSubmitting}
                required
                className='min-h-11'
                {...register('recipientName')}
              />
              <FormFieldError
                id='edit-recipient-name-error'
                message={errors.recipientName?.message}
              />
            </div>

            <div className='space-y-2'>
              <Label htmlFor='edit-blood-group' className='flex w-full items-center justify-between gap-2'>{t('bloodGroup')} <span className='text-[11px] font-medium text-primary'>{t('required')}</span></Label>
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
                        id='edit-blood-group'
                        className='min-h-11 w-full'
                        aria-invalid={Boolean(fieldState.error)}
                        aria-describedby={
                          fieldState.error
                            ? 'edit-blood-group-error'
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
                      id='edit-blood-group-error'
                      message={fieldState.error?.message}
                    />
                  </>
                )}
              />
            </div>
            </div>
          </section>

          <section className='home-reveal space-y-4 border-t border-border/60 pt-6' aria-labelledby='edit-location-section-heading'>
            <div>
              <h2 id='edit-location-section-heading' className='font-heading text-base font-semibold text-foreground'>{t('locationTitle')}</h2>
              <p className='mt-1 text-xs text-muted-foreground'>{t('editLocationDescription')}</p>
            </div>
            <div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
            <div className='space-y-2'>
              <Label htmlFor='edit-district' className='flex w-full items-center justify-between gap-2'>{t('district')} <span className='text-[11px] font-medium text-primary'>{t('required')}</span></Label>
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
                        id='edit-district'
                        className='min-h-11 w-full'
                        aria-invalid={Boolean(fieldState.error)}
                        aria-describedby={
                          fieldState.error ? 'edit-district-error' : undefined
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
                      id='edit-district-error'
                      message={fieldState.error?.message}
                    />
                  </>
                )}
              />
            </div>

            <div className='space-y-2'>
              <Label htmlFor='edit-upazila' className='flex w-full items-center justify-between gap-2'>{t('upazila')} <span className='text-[11px] font-medium text-primary'>{t('required')}</span></Label>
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
                        id='edit-upazila'
                        className='min-h-11 w-full'
                        aria-invalid={Boolean(fieldState.error)}
                        aria-describedby={
                          fieldState.error ? 'edit-upazila-error' : undefined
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
                      id='edit-upazila-error'
                      message={fieldState.error?.message}
                    />
                  </>
                )}
              />
            </div>

            <div className='space-y-2'>
              <Label htmlFor='edit-hospital-name' className='flex w-full items-center justify-between gap-2'>{t('hospitalName')} <span className='text-[11px] font-medium text-primary'>{t('required')}</span></Label>
              <Input
                id='edit-hospital-name'
                placeholder={t('hospitalNamePlaceholder')}
                aria-invalid={Boolean(errors.hospitalName)}
                aria-describedby={
                  errors.hospitalName ? 'edit-hospital-name-error' : undefined
                }
                disabled={isSubmitting}
                required
                className='min-h-11'
                {...register('hospitalName')}
              />
              <FormFieldError
                id='edit-hospital-name-error'
                message={errors.hospitalName?.message}
              />
            </div>

            <div className='space-y-2'>
              <Label htmlFor='edit-full-address' className='flex w-full items-center justify-between gap-2'>{t('fullAddress')} <span className='text-[11px] font-medium text-primary'>{t('required')}</span></Label>
              <Input
                id='edit-full-address'
                placeholder={t('fullAddressPlaceholder')}
                aria-invalid={Boolean(errors.fullAddress)}
                aria-describedby={
                  errors.fullAddress ? 'edit-full-address-error' : undefined
                }
                disabled={isSubmitting}
                required
                className='min-h-11'
                {...register('fullAddress')}
              />
              <FormFieldError
                id='edit-full-address-error'
                message={errors.fullAddress?.message}
              />
            </div>
            </div>
          </section>

          <section className='home-reveal space-y-4 border-t border-border/60 pt-6' aria-labelledby='edit-timing-section-heading'>
            <div>
              <h2 id='edit-timing-section-heading' className='font-heading text-base font-semibold text-foreground'>{t('timingTitle')}</h2>
              <p className='mt-1 text-xs text-muted-foreground'>{t('timingDescription')}</p>
            </div>
            <div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
            <div className='space-y-2'>
              <Label htmlFor='edit-donation-date' className='flex w-full items-center justify-between gap-2'>{t('donationDate')} <span className='text-[11px] font-medium text-primary'>{t('required')}</span></Label>
              <Input
                id='edit-donation-date'
                type='date'
                aria-invalid={Boolean(errors.donationDate)}
                aria-describedby={
                  errors.donationDate ? 'edit-donation-date-error' : undefined
                }
                disabled={isSubmitting}
                required
                className='min-h-11'
                {...register('donationDate')}
              />
              <FormFieldError
                id='edit-donation-date-error'
                message={errors.donationDate?.message}
              />
            </div>

            <div className='space-y-2'>
              <Label htmlFor='edit-donation-time' className='flex w-full items-center justify-between gap-2'>{t('donationTime')} <span className='text-[11px] font-medium text-primary'>{t('required')}</span></Label>
              <Input
                id='edit-donation-time'
                type='time'
                aria-invalid={Boolean(errors.donationTime)}
                aria-describedby={
                  errors.donationTime ? 'edit-donation-time-error' : undefined
                }
                disabled={isSubmitting}
                required
                className='min-h-11'
                {...register('donationTime')}
              />
              <FormFieldError
                id='edit-donation-time-error'
                message={errors.donationTime?.message}
              />
            </div>
            </div>
          </section>

          <section className='home-reveal space-y-4 border-t border-border/60 pt-6' aria-labelledby='edit-message-section-heading'>
            <div>
              <h2 id='edit-message-section-heading' className='font-heading text-base font-semibold text-foreground'>{t('messageTitle')}</h2>
              <p className='mt-1 text-xs text-muted-foreground'>{t('messageDescription')}</p>
            </div>
            <div className='space-y-2'>
              <Label htmlFor='edit-request-message' className='flex w-full items-center justify-between gap-2'>{t('requestMessage')} <span className='text-[11px] font-medium text-primary'>{t('required')}</span></Label>
              <textarea
                id='edit-request-message'
                rows={3}
                placeholder={t('requestMessagePlaceholder')}
                aria-invalid={Boolean(errors.requestMessage)}
                aria-describedby={
                  errors.requestMessage
                    ? 'edit-request-message-error'
                    : undefined
                }
                disabled={isSubmitting}
                className='min-h-28 w-full rounded-md border border-input bg-background px-3 py-3 text-sm text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50'
                required
                {...register('requestMessage')}
              />
              <FormFieldError
                id='edit-request-message-error'
                message={errors.requestMessage?.message}
              />
            </div>
          </section>
          </div>

          <DialogFooter className='home-reveal border-t border-border/60 bg-muted/15 px-5 py-4 sm:px-7'>
            <Button
              type='button'
              variant='outline'
              onClick={onClose}
              disabled={isSubmitting}
            >
              {tActions('cancel')}
            </Button>
            <Button
              type='submit'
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
                  {t('saving')}
                </>
              ) : (
                <>
                  <Save className='size-4' aria-hidden='true' />
                  {t('saveChanges')}
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
        </HomepageMotion>
      </DialogContent>
    </Dialog>
  )
}
