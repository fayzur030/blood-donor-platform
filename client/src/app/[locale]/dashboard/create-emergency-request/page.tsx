'use client'

import { useMemo } from 'react'
import { Controller, FormProvider, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslations } from 'next-intl'
import { toast } from 'sonner'

import RoleGuard from '@/components/auth/RoleGuard'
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
import { useDashboard } from '@/features/dashboards/components/dashboard-context'
import { DonationRequestFormFields } from '@/features/donations/components/donation-request-form-fields'
import { DonationRequestFormShell } from '@/features/donations/components/donation-request-form-shell'
import {
  getEmergencyDonationRequestSchema,
  type EmergencyDonationRequestFormValues,
} from '@/features/donations/schemas/emergency-donation-request.schema'
import {
  createDonationRequest,
  DonationRequestApiError,
} from '@/features/donations/services/donations'
import { useRouter } from '@/i18n/navigation'

function CreateEmergencyDonationRequestContent() {
  const t = useTranslations('DonationRequestForm')
  const { role } = useDashboard()
  const router = useRouter()
  const formSchema = useMemo(
    () =>
      getEmergencyDonationRequestSchema({
        recipientNameRequired: t('validation.recipientNameRequired'),
        bloodGroupRequired: t('validation.bloodGroupRequired'),
        districtRequired: t('validation.districtRequired'),
        upazilaRequired: t('validation.upazilaRequired'),
        hospitalNameRequired: t('validation.hospitalNameRequired'),
        fullAddressRequired: t('validation.fullAddressRequired'),
        donationDateRequired: t('validation.requiredDateRequired'),
        donationTimeRequired: t('validation.requiredTimeRequired'),
        contactInfoRequired: t('validation.contactInfoRequired'),
        requestMessageRequired: t('validation.emergencyDescriptionRequired'),
        requiredUnitsRequired: t('validation.requiredUnitsRequired'),
        urgencyLevelRequired: t('validation.urgencyLevelRequired'),
        expiresAtRequired: t('validation.expiresAtRequired'),
        expiresAtFuture: t('validation.expiresAtFuture'),
      }),
    [t]
  )

  const form = useForm<EmergencyDonationRequestFormValues>({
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
      contactInfo: '',
      requestMessage: '',
      requiredUnits: 1,
      urgencyLevel: 'urgent',
      expiresAt: '',
    },
  })

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      await createDonationRequest({
        ...values,
        requestType: 'emergency',
        expiresAt: new Date(values.expiresAt).toISOString(),
      })

      toast.success(t('emergencyCreateSuccess'))
      form.reset()
      if (role === 'admin') {
        router.push('/dashboard/all-blood-donation-request')
      }
    } catch (error) {
      if (error instanceof DonationRequestApiError) {
        if (error.fieldErrors) {
          for (const [field, message] of Object.entries(error.fieldErrors)) {
            if (field in values) {
              form.setError(
                field as keyof EmergencyDonationRequestFormValues,
                {
                  type: 'server',
                  message,
                }
              )
            }
          }
        }
        toast.error(error.message)
        return
      }

      toast.error(t('emergencyCreateError'))
    }
  })

  return (
    <FormProvider {...form}>
      <DonationRequestFormShell
        mode='emergency'
        onSubmit={onSubmit}
        isSubmitting={form.formState.isSubmitting}
      >
          <DonationRequestFormFields
            mode='emergency'
            patientChildren={
              <>
                <div className='space-y-2'>
                  <Label
                    htmlFor='required-units'
                    className='flex w-full items-center justify-between gap-2'
                  >
                    {t('requiredUnits')}
                    <span className='text-[11px] font-medium text-primary'>
                      {t('required')}
                    </span>
                  </Label>
                  <Input
                    id='required-units'
                    type='number'
                    min={1}
                    step={1}
                    placeholder={t('requiredUnitsPlaceholder')}
                    aria-invalid={Boolean(form.formState.errors.requiredUnits)}
                    aria-describedby={
                      form.formState.errors.requiredUnits
                        ? 'required-units-error'
                        : undefined
                    }
                    disabled={form.formState.isSubmitting}
                    required
                    className='min-h-11'
                    {...form.register('requiredUnits', { valueAsNumber: true })}
                  />
                  <FormFieldError
                    id='required-units-error'
                    message={form.formState.errors.requiredUnits?.message}
                  />
                </div>

                <div className='space-y-2'>
                  <Label
                    htmlFor='urgency-level'
                    className='flex w-full items-center justify-between gap-2'
                  >
                    {t('urgencyLevel')}
                    <span className='text-[11px] font-medium text-primary'>
                      {t('required')}
                    </span>
                  </Label>
                  <Controller
                    control={form.control}
                    name='urgencyLevel'
                    render={({ field, fieldState }) => (
                      <>
                        <Select
                          value={field.value}
                          onValueChange={(value) =>
                            field.onChange(value ?? 'urgent')
                          }
                          disabled={form.formState.isSubmitting}
                        >
                          <SelectTrigger
                            id='urgency-level'
                            className='min-h-11 w-full'
                            aria-invalid={Boolean(fieldState.error)}
                          >
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value='urgent'>
                              {t('urgencyUrgent')}
                            </SelectItem>
                            <SelectItem value='critical'>
                              {t('urgencyCritical')}
                            </SelectItem>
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
              </>
            }
            timingChildren={
              <div className='space-y-2 sm:col-span-2'>
                <Label
                  htmlFor='expires-at'
                  className='flex w-full items-center justify-between gap-2'
                >
                  {t('expiresAt')}
                  <span className='text-[11px] font-medium text-primary'>
                    {t('required')}
                  </span>
                </Label>
                <Input
                  id='expires-at'
                  type='datetime-local'
                  aria-invalid={Boolean(form.formState.errors.expiresAt)}
                  aria-describedby={
                    form.formState.errors.expiresAt
                      ? 'expires-at-error'
                      : undefined
                  }
                  disabled={form.formState.isSubmitting}
                  required
                  className='min-h-11'
                  {...form.register('expiresAt')}
                />
                <FormFieldError
                  id='expires-at-error'
                  message={form.formState.errors.expiresAt?.message}
                />
              </div>
            }
          >
          </DonationRequestFormFields>
      </DonationRequestFormShell>
    </FormProvider>
  )
}

export default function CreateEmergencyRequestPage() {
  return (
    <RoleGuard allowedRoles={['admin', 'donor']}>
      <CreateEmergencyDonationRequestContent />
    </RoleGuard>
  )
}
