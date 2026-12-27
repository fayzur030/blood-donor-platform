'use client'

import { useMemo } from 'react'
import { FormProvider, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslations } from 'next-intl'
import { toast } from 'sonner'

import RoleGuard from '@/components/auth/RoleGuard'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useDashboard } from '@/features/dashboards/components/dashboard-context'
import { DonationRequestFormFields } from '@/features/donations/components/donation-request-form-fields'
import { DonationRequestFormShell } from '@/features/donations/components/donation-request-form-shell'
import {
  getNormalDonationRequestSchema,
  type NormalDonationRequestFormValues,
} from '@/features/donations/schemas/normal-donation-request.schema'
import {
  createDonationRequest,
  DonationRequestApiError,
} from '@/features/donations/services/donations'
import { useRouter } from '@/i18n/navigation'

function CreateNormalDonationRequestContent() {
  const t = useTranslations('DonationRequestForm')
  const { role, user } = useDashboard()
  const router = useRouter()
  const formSchema = useMemo(
    () =>
      getNormalDonationRequestSchema({
        recipientNameRequired: t('validation.recipientNameRequired'),
        bloodGroupRequired: t('validation.bloodGroupRequired'),
        districtRequired: t('validation.districtRequired'),
        upazilaRequired: t('validation.upazilaRequired'),
        hospitalNameRequired: t('validation.hospitalNameRequired'),
        fullAddressRequired: t('validation.fullAddressRequired'),
        donationDateRequired: t('validation.donationDateRequired'),
        donationTimeRequired: t('validation.donationTimeRequired'),
        contactInfoRequired: t('validation.contactInfoRequired'),
        requestMessageRequired: t('validation.requestMessageRequired'),
      }),
    [t]
  )

  const form = useForm<NormalDonationRequestFormValues>({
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
    },
  })

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      await createDonationRequest({
        ...values,
        requestType: 'normal',
        urgencyLevel: 'normal',
      })

      toast.success(t('createSuccess'))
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
                field as keyof NormalDonationRequestFormValues,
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

      toast.error(t('createError'))
    }
  })

  return (
    <FormProvider {...form}>
      <DonationRequestFormShell
        mode='normal'
        onSubmit={onSubmit}
        isSubmitting={form.formState.isSubmitting}
      >
        <div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
          <div className='space-y-2'>
            <Label htmlFor='requester-name'>{t('requesterName')}</Label>
            <Input
              id='requester-name'
              value={user?.name ?? ''}
              readOnly
              className='min-h-11'
            />
          </div>
          <div className='space-y-2'>
            <Label htmlFor='requester-email'>{t('requesterEmail')}</Label>
            <Input
              id='requester-email'
              type='email'
              value={user?.email ?? ''}
              readOnly
              className='min-h-11'
            />
          </div>
        </div>
        <DonationRequestFormFields mode='normal' />
      </DonationRequestFormShell>
    </FormProvider>
  )
}

export default function CreateDonationRequestPage() {
  return (
    <RoleGuard allowedRoles={['admin', 'donor']}>
      <CreateNormalDonationRequestContent />
    </RoleGuard>
  )
}
