'use client'

import { Controller, useForm, useWatch } from 'react-hook-form'
import { useRouter } from 'next/navigation'
import { zodResolver } from '@hookform/resolvers/zod'
import { LoaderCircle, PlusCircle } from 'lucide-react'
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
  BANGLADESH_DISTRICTS,
  BLOOD_GROUPS,
} from '@shared/bangladesh-locations'
import { useDashboard } from '@/features/dashboards/components/dashboard-context'
import { AccountStatusBadge } from '@/features/dashboards/components/dashboard-shared'
import { ROLE_META } from '@/features/dashboards/nav-config'
import {
  createDonationRequestSchema,
  type CreateDonationRequestFormValues,
} from '@/features/donations/schemas/create-donation-request.schema'
import {
  createDonationRequest,
  DonationRequestApiError,
} from '@/features/donations/services/donations'

function CreateDonationRequestContent() {
  const { user, profile, role } = useDashboard()
  const router = useRouter()
  const roleMeta = role ? ROLE_META[role] : null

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
    resolver: zodResolver(createDonationRequestSchema),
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
    },
  })

  const district = useWatch({ control, name: 'district' })
  const availableUpazilas =
    BANGLADESH_DISTRICTS.find((d) => d.name === district)?.upazilas ?? []

  const onSubmit = handleSubmit(async (values) => {
    try {
      await createDonationRequest(values)

      toast.success('Donation request created successfully.')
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

      toast.error('Unable to create donation request. Please try again.')
    }
  })

  return (
    <div className='space-y-6'>
      <div>
        <h1 className='font-heading text-2xl font-semibold tracking-tight text-foreground'>
          Create Donation Request
        </h1>
        <p className='mt-1 text-body-sm text-muted-foreground'>
          Provide recipient and hospital details to request an urgent blood
          donation.
        </p>
      </div>

      <Card className='border-border/80 bg-card shadow-none'>
        <CardHeader className='border-b border-border/60 pb-4'>
          <CardTitle className='font-heading text-lg font-semibold'>
            Request Details
          </CardTitle>
          <CardDescription>
            Requester information is automatically linked to your account.
          </CardDescription>
        </CardHeader>

        <CardContent className='pt-6'>
          <form onSubmit={onSubmit} className='space-y-5' noValidate>
            <div className='grid grid-cols-1 gap-5 sm:grid-cols-2'>
              <div className='space-y-2'>
                <Label htmlFor='requester-name'>Requester Name</Label>
                <Input id='requester-name' value={user?.name ?? ''} disabled />
              </div>

              <div className='space-y-2'>
                <Label htmlFor='requester-email'>Requester Email</Label>
                <Input
                  id='requester-email'
                  value={user?.email ?? ''}
                  disabled
                />
              </div>

              <div className='space-y-2'>
                <Label htmlFor='recipient-name'>Recipient Name</Label>
                <Input
                  id='recipient-name'
                  placeholder='Enter patient or recipient name'
                  aria-invalid={Boolean(errors.recipientName)}
                  aria-describedby={
                    errors.recipientName ? 'recipient-name-error' : undefined
                  }
                  disabled={isSubmitting}
                  required
                  {...register('recipientName')}
                />
                <FormFieldError
                  id='recipient-name-error'
                  message={errors.recipientName?.message}
                />
              </div>

              <div className='space-y-2'>
                <Label htmlFor='req-blood-group'>Blood Group</Label>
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
                          className='min-h-11 w-full sm:min-h-8'
                          aria-invalid={Boolean(fieldState.error)}
                          aria-describedby={
                            fieldState.error
                              ? 'req-blood-group-error'
                              : undefined
                          }
                        >
                          <SelectValue placeholder='Select blood group' />
                        </SelectTrigger>
                        <SelectContent>
                          {BLOOD_GROUPS.map((bg) => (
                            <SelectItem key={bg} value={bg}>
                              {bg}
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

              <div className='space-y-2'>
                <Label htmlFor='req-district'>Recipient District</Label>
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
                          className='min-h-11 w-full sm:min-h-8'
                          aria-invalid={Boolean(fieldState.error)}
                          aria-describedby={
                            fieldState.error ? 'req-district-error' : undefined
                          }
                        >
                          <SelectValue placeholder='Select district' />
                        </SelectTrigger>
                        <SelectContent>
                          {BANGLADESH_DISTRICTS.map((d) => (
                            <SelectItem key={d.name} value={d.name}>
                              {d.name}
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
                <Label htmlFor='req-upazila'>Recipient Upazila</Label>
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
                          className='min-h-11 w-full sm:min-h-8'
                          aria-invalid={Boolean(fieldState.error)}
                          aria-describedby={
                            fieldState.error ? 'req-upazila-error' : undefined
                          }
                        >
                          <SelectValue placeholder='Select upazila' />
                        </SelectTrigger>
                        <SelectContent>
                          {availableUpazilas.map((u) => (
                            <SelectItem key={u} value={u}>
                              {u}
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
                <Label htmlFor='hospital-name'>Hospital Name</Label>
                <Input
                  id='hospital-name'
                  placeholder='e.g. Dhaka Medical College Hospital'
                  aria-invalid={Boolean(errors.hospitalName)}
                  aria-describedby={
                    errors.hospitalName ? 'hospital-name-error' : undefined
                  }
                  disabled={isSubmitting}
                  required
                  {...register('hospitalName')}
                />
                <FormFieldError
                  id='hospital-name-error'
                  message={errors.hospitalName?.message}
                />
              </div>

              <div className='space-y-2'>
                <Label htmlFor='full-address'>Full Address Line</Label>
                <Input
                  id='full-address'
                  placeholder='Ward, road, or street address'
                  aria-invalid={Boolean(errors.fullAddress)}
                  aria-describedby={
                    errors.fullAddress ? 'full-address-error' : undefined
                  }
                  disabled={isSubmitting}
                  required
                  {...register('fullAddress')}
                />
                <FormFieldError
                  id='full-address-error'
                  message={errors.fullAddress?.message}
                />
              </div>

              <div className='space-y-2'>
                <Label htmlFor='donation-date'>Donation Date</Label>
                <Input
                  id='donation-date'
                  type='date'
                  aria-invalid={Boolean(errors.donationDate)}
                  aria-describedby={
                    errors.donationDate ? 'donation-date-error' : undefined
                  }
                  disabled={isSubmitting}
                  required
                  {...register('donationDate')}
                />
                <FormFieldError
                  id='donation-date-error'
                  message={errors.donationDate?.message}
                />
              </div>

              <div className='space-y-2'>
                <Label htmlFor='donation-time'>Donation Time</Label>
                <Input
                  id='donation-time'
                  type='time'
                  aria-invalid={Boolean(errors.donationTime)}
                  aria-describedby={
                    errors.donationTime ? 'donation-time-error' : undefined
                  }
                  disabled={isSubmitting}
                  required
                  {...register('donationTime')}
                />
                <FormFieldError
                  id='donation-time-error'
                  message={errors.donationTime?.message}
                />
              </div>

              <div className='space-y-2 sm:col-span-2'>
                <Label htmlFor='request-message'>Request Message</Label>
                <textarea
                  id='request-message'
                  rows={3}
                  placeholder='Share why blood is needed and any helpful instructions for the donor…'
                  aria-invalid={Boolean(errors.requestMessage)}
                  aria-describedby={
                    errors.requestMessage ? 'request-message-error' : undefined
                  }
                  disabled={isSubmitting}
                  className='min-h-11 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50'
                  required
                  {...register('requestMessage')}
                />
                <FormFieldError
                  id='request-message-error'
                  message={errors.requestMessage?.message}
                />
              </div>
            </div>

            <div className='flex justify-end border-t border-border/60 pt-4'>
              <Button
                type='submit'
                size='lg'
                className='gap-2'
                disabled={isSubmitting}
                aria-busy={isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <LoaderCircle
                      className='size-4 animate-spin'
                      aria-hidden='true'
                    />
                    Submitting...
                  </>
                ) : (
                  <>
                    <PlusCircle className='size-4' aria-hidden='true' />
                    Submit Request
                  </>
                )}
              </Button>
            </div>
          </form>

          <div className='mt-5 border-t border-border/60 pt-4'>
            <h2 className='text-sm font-medium text-foreground'>
              Account Information
            </h2>
            <dl className='mt-3 flex flex-wrap items-center gap-x-6 gap-y-3'>
              <div className='flex items-center gap-2'>
                <dt className='text-sm text-muted-foreground'>Role</dt>
                <dd>
                  {roleMeta && (
                    <Badge
                      variant='outline'
                      className={roleMeta.badgeClassName}
                    >
                      {roleMeta.label}
                    </Badge>
                  )}
                </dd>
              </div>
              <div className='flex items-center gap-2'>
                <dt className='text-sm text-muted-foreground'>
                  Account Status
                </dt>
                <dd>
                  <AccountStatusBadge status={profile.status} />
                </dd>
              </div>
            </dl>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

export default function CreateDonationRequestPage() {
  return (
    <RoleGuard
      allowedRoles={['admin', 'donor']}
      requireActiveRoles={['admin', 'donor']}
    >
      <CreateDonationRequestContent />
    </RoleGuard>
  )
}
