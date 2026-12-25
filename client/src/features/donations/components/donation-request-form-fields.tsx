'use client'

import type { ReactNode } from 'react'
import {
  Controller,
  useFormContext,
  useWatch,
} from 'react-hook-form'
import { useLocale, useTranslations } from 'next-intl'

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
import type { CommonDonationRequestFormValues } from '@/features/donations/schemas/create-donation-request.schema'

interface DonationRequestFormFieldsProps {
  mode: 'normal' | 'emergency'
  patientChildren?: ReactNode
  timingChildren?: ReactNode
}

export function DonationRequestFormFields({
  mode,
  patientChildren,
  timingChildren,
}: DonationRequestFormFieldsProps) {
  const t = useTranslations('DonationRequestForm')
  const locale = resolveAppLocale(useLocale())
  const {
    register,
    control,
    setValue,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useFormContext<CommonDonationRequestFormValues>()
  const district = useWatch({ control, name: 'district' })
  const availableUpazilas =
    BANGLADESH_DISTRICTS.find((item) => item.name === district)?.upazilas ?? []

  return (
    <>
      <section
        className='home-reveal space-y-4'
        aria-labelledby='patient-section-heading'
      >
        <div>
          <h2
            id='patient-section-heading'
            className='font-heading text-base font-semibold text-foreground'
          >
            {t('patientTitle')}
          </h2>
          <p className='mt-1 text-xs text-muted-foreground'>
            {t('patientDescription')}
          </p>
        </div>
        <div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
          <div className='space-y-2'>
            <Label
              htmlFor='recipient-name'
              className='flex w-full items-center justify-between gap-2'
            >
              {t('recipientName')}
              <span className='text-[11px] font-medium text-primary'>
                {t('required')}
              </span>
            </Label>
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
            <Label
              htmlFor='req-blood-group'
              className='flex w-full items-center justify-between gap-2'
            >
              {t('bloodGroup')}
              <span className='text-[11px] font-medium text-primary'>
                {t('required')}
              </span>
            </Label>
            <Controller
              control={control}
              name='bloodGroup'
              render={({ field, fieldState }) => (
                <>
                  <Select
                    value={field.value}
                    onValueChange={(value) => field.onChange(value ?? '')}
                    disabled={isSubmitting}
                  >
                    <SelectTrigger
                      id='req-blood-group'
                      className='min-h-11 w-full'
                      aria-invalid={Boolean(fieldState.error)}
                      aria-describedby={
                        fieldState.error ? 'req-blood-group-error' : undefined
                      }
                    >
                      <SelectValue placeholder={t('selectBloodGroup')} />
                    </SelectTrigger>
                    <SelectContent>
                      {BLOOD_GROUPS.map((bloodGroup) => (
                        <SelectItem key={bloodGroup} value={bloodGroup}>
                          <span aria-hidden='true'>
                            {formatBloodGroup(bloodGroup)}
                          </span>
                          <span className='sr-only'>
                            {getBloodGroupAccessibleLabel(bloodGroup, locale)}
                          </span>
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

          {patientChildren}
        </div>
      </section>

      <section
        className='home-reveal space-y-4 border-t border-border/60 pt-6'
        aria-labelledby='location-section-heading'
      >
        <div>
          <h2
            id='location-section-heading'
            className='font-heading text-base font-semibold text-foreground'
          >
            {t('locationTitle')}
          </h2>
          <p className='mt-1 text-xs text-muted-foreground'>
            {t('locationDescription')}
          </p>
        </div>
        <div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
          <div className='space-y-2'>
            <Label
              htmlFor='req-district'
              className='flex w-full items-center justify-between gap-2'
            >
              {t('district')}
              <span className='text-[11px] font-medium text-primary'>
                {t('required')}
              </span>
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
                        {(value: string) =>
                          value
                            ? getDistrictDisplayName(value, locale)
                            : t('selectDistrict')
                        }
                      </SelectValue>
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
                    id='req-district-error'
                    message={fieldState.error?.message}
                  />
                </>
              )}
            />
          </div>

          <div className='space-y-2'>
            <Label
              htmlFor='req-upazila'
              className='flex w-full items-center justify-between gap-2'
            >
              {t('upazila')}
              <span className='text-[11px] font-medium text-primary'>
                {t('required')}
              </span>
            </Label>
            <Controller
              control={control}
              name='upazila'
              render={({ field, fieldState }) => (
                <>
                  <Select
                    value={field.value}
                    onValueChange={(value) => field.onChange(value ?? '')}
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
                        {(value: string) =>
                          value
                            ? getUpazilaDisplayName(value, locale)
                            : t('selectUpazila')
                        }
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {availableUpazilas.map((upazila) => (
                        <SelectItem key={upazila} value={upazila}>
                          {getUpazilaDisplayName(upazila, locale)}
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
            <Label
              htmlFor='hospital-name'
              className='flex w-full items-center justify-between gap-2'
            >
              {t('hospitalName')}
              <span className='text-[11px] font-medium text-primary'>
                {t('required')}
              </span>
            </Label>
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
            <Label
              htmlFor='full-address'
              className='flex w-full items-center justify-between gap-2'
            >
              {t('fullAddress')}
              <span className='text-[11px] font-medium text-primary'>
                {t('required')}
              </span>
            </Label>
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

      <section
        className='home-reveal space-y-4 border-t border-border/60 pt-6'
        aria-labelledby='timing-section-heading'
      >
        <div>
          <h2
            id='timing-section-heading'
            className='font-heading text-base font-semibold text-foreground'
          >
            {t('timingTitle')}
          </h2>
          <p className='mt-1 text-xs text-muted-foreground'>
            {t('timingDescription')}
          </p>
        </div>
        <div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
          {timingChildren}

          <div className='space-y-2'>
            <Label
              htmlFor='donation-date'
              className='flex w-full items-center justify-between gap-2'
            >
              {mode === 'emergency' ? t('requiredDate') : t('donationDate')}
              <span className='text-[11px] font-medium text-primary'>
                {t('required')}
              </span>
            </Label>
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
            <Label
              htmlFor='donation-time'
              className='flex w-full items-center justify-between gap-2'
            >
              {mode === 'emergency' ? t('requiredTime') : t('donationTime')}
              <span className='text-[11px] font-medium text-primary'>
                {t('required')}
              </span>
            </Label>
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

          <div className='space-y-2 sm:col-span-2'>
              <Label
                htmlFor='contact-info'
                className='flex w-full items-center justify-between gap-2'
              >
                {t('contactInfo')}
                <span className='text-[11px] font-medium text-primary'>
                  {t('required')}
                </span>
              </Label>
              <Input
                id='contact-info'
                placeholder={t('contactInfoPlaceholder')}
                aria-invalid={Boolean(errors.contactInfo)}
                aria-describedby={
                  errors.contactInfo ? 'contact-info-error' : undefined
                }
                disabled={isSubmitting}
                required
                className='min-h-11'
                {...register('contactInfo')}
              />
              <FormFieldError
                id='contact-info-error'
                message={errors.contactInfo?.message}
              />
          </div>
        </div>
      </section>

      <section
        className='home-reveal space-y-4 border-t border-border/60 pt-6'
        aria-labelledby='message-section-heading'
      >
        <div>
          <h2
            id='message-section-heading'
            className='font-heading text-base font-semibold text-foreground'
          >
            {t('messageTitle')}
          </h2>
          <p className='mt-1 text-xs text-muted-foreground'>
            {t('messageDescription')}
          </p>
        </div>
        <div className='space-y-2'>
          <Label
            htmlFor='request-message'
            className='flex w-full items-center justify-between gap-2'
          >
            {mode === 'emergency'
              ? t('emergencyDescription')
              : t('requestMessage')}
            <span className='text-[11px] font-medium text-primary'>
              {t('required')}
            </span>
          </Label>
          <textarea
            id='request-message'
            rows={3}
            placeholder={
              mode === 'emergency'
                ? t('emergencyDescriptionPlaceholder')
                : t('requestMessagePlaceholder')
            }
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
    </>
  )
}
