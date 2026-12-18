'use client'

import { Controller, useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { LoaderCircle, Save } from 'lucide-react'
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
import {
  BANGLADESH_DISTRICTS,
  BLOOD_GROUPS,
} from '@/features/auth/data/bangladesh-locations'
import {
  createDonationRequestSchema,
  type CreateDonationRequestFormValues,
} from '@/features/donations/schemas/create-donation-request.schema'
import {
  DonationRequestApiError,
  updateDonationRequest,
} from '@/features/donations/services/donations'
import type { DonationRequestRecord } from '@/features/donations/types'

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
  }
}

export function EditDonationRequestDialog({
  request,
  onClose,
  onUpdated,
}: EditDonationRequestDialogProps) {
  const {
    register,
    control,
    handleSubmit,
    setValue,
    clearErrors,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CreateDonationRequestFormValues>({
    resolver: zodResolver(createDonationRequestSchema),
    defaultValues: toFormValues(request),
  })

  const district = useWatch({ control, name: 'district' })
  const availableUpazilas =
    BANGLADESH_DISTRICTS.find((d) => d.name === district)?.upazilas ?? []

  const onSubmit = handleSubmit(async (values) => {
    try {
      await updateDonationRequest(request.id, values)
      toast.success('Donation request updated successfully.')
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

      toast.error('Unable to update donation request. Please try again.')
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
        className='max-h-[90vh] overflow-y-auto sm:max-w-2xl'
      >
        <form onSubmit={onSubmit} className='space-y-5' noValidate>
          <DialogHeader>
            <DialogTitle className='font-heading text-lg font-semibold'>
              Edit Donation Request
            </DialogTitle>
            <DialogDescription>
              Update the recipient, hospital, or scheduling details for this
              request.
            </DialogDescription>
          </DialogHeader>

          <div className='grid grid-cols-1 gap-5 sm:grid-cols-2'>
            <div className='space-y-2'>
              <Label htmlFor='edit-requester-name'>Requester Name</Label>
              <Input
                id='edit-requester-name'
                value={request.requesterName}
                disabled
              />
            </div>

            <div className='space-y-2'>
              <Label htmlFor='edit-requester-email'>Requester Email</Label>
              <Input
                id='edit-requester-email'
                value={request.requesterEmail}
                disabled
              />
            </div>

            <div className='space-y-2'>
              <Label htmlFor='edit-recipient-name'>Recipient Name</Label>
              <Input
                id='edit-recipient-name'
                placeholder='Enter patient or recipient name'
                aria-invalid={Boolean(errors.recipientName)}
                aria-describedby={
                  errors.recipientName ? 'edit-recipient-name-error' : undefined
                }
                disabled={isSubmitting}
                required
                {...register('recipientName')}
              />
              <FormFieldError
                id='edit-recipient-name-error'
                message={errors.recipientName?.message}
              />
            </div>

            <div className='space-y-2'>
              <Label htmlFor='edit-blood-group'>Blood Group</Label>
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
                        aria-invalid={Boolean(fieldState.error)}
                        aria-describedby={
                          fieldState.error
                            ? 'edit-blood-group-error'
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
                      id='edit-blood-group-error'
                      message={fieldState.error?.message}
                    />
                  </>
                )}
              />
            </div>

            <div className='space-y-2'>
              <Label htmlFor='edit-district'>Recipient District</Label>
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
                        aria-invalid={Boolean(fieldState.error)}
                        aria-describedby={
                          fieldState.error ? 'edit-district-error' : undefined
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
                      id='edit-district-error'
                      message={fieldState.error?.message}
                    />
                  </>
                )}
              />
            </div>

            <div className='space-y-2'>
              <Label htmlFor='edit-upazila'>Recipient Upazila</Label>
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
                        aria-invalid={Boolean(fieldState.error)}
                        aria-describedby={
                          fieldState.error ? 'edit-upazila-error' : undefined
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
                      id='edit-upazila-error'
                      message={fieldState.error?.message}
                    />
                  </>
                )}
              />
            </div>

            <div className='space-y-2'>
              <Label htmlFor='edit-hospital-name'>Hospital Name</Label>
              <Input
                id='edit-hospital-name'
                placeholder='e.g. Dhaka Medical College Hospital'
                aria-invalid={Boolean(errors.hospitalName)}
                aria-describedby={
                  errors.hospitalName ? 'edit-hospital-name-error' : undefined
                }
                disabled={isSubmitting}
                required
                {...register('hospitalName')}
              />
              <FormFieldError
                id='edit-hospital-name-error'
                message={errors.hospitalName?.message}
              />
            </div>

            <div className='space-y-2'>
              <Label htmlFor='edit-full-address'>Full Address Line</Label>
              <Input
                id='edit-full-address'
                placeholder='Ward, road, or street address'
                aria-invalid={Boolean(errors.fullAddress)}
                aria-describedby={
                  errors.fullAddress ? 'edit-full-address-error' : undefined
                }
                disabled={isSubmitting}
                required
                {...register('fullAddress')}
              />
              <FormFieldError
                id='edit-full-address-error'
                message={errors.fullAddress?.message}
              />
            </div>

            <div className='space-y-2'>
              <Label htmlFor='edit-donation-date'>Donation Date</Label>
              <Input
                id='edit-donation-date'
                type='date'
                aria-invalid={Boolean(errors.donationDate)}
                aria-describedby={
                  errors.donationDate ? 'edit-donation-date-error' : undefined
                }
                disabled={isSubmitting}
                required
                {...register('donationDate')}
              />
              <FormFieldError
                id='edit-donation-date-error'
                message={errors.donationDate?.message}
              />
            </div>

            <div className='space-y-2'>
              <Label htmlFor='edit-donation-time'>Donation Time</Label>
              <Input
                id='edit-donation-time'
                type='time'
                aria-invalid={Boolean(errors.donationTime)}
                aria-describedby={
                  errors.donationTime ? 'edit-donation-time-error' : undefined
                }
                disabled={isSubmitting}
                required
                {...register('donationTime')}
              />
              <FormFieldError
                id='edit-donation-time-error'
                message={errors.donationTime?.message}
              />
            </div>

            <div className='space-y-2 sm:col-span-2'>
              <Label htmlFor='edit-request-message'>Request Message</Label>
              <textarea
                id='edit-request-message'
                rows={3}
                placeholder='Share why blood is needed and any helpful instructions for the donor…'
                aria-invalid={Boolean(errors.requestMessage)}
                aria-describedby={
                  errors.requestMessage
                    ? 'edit-request-message-error'
                    : undefined
                }
                disabled={isSubmitting}
                className='w-full rounded-lg border border-input bg-transparent px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50'
                required
                {...register('requestMessage')}
              />
              <FormFieldError
                id='edit-request-message-error'
                message={errors.requestMessage?.message}
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              type='button'
              variant='outline'
              onClick={onClose}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              type='submit'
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
                  Saving...
                </>
              ) : (
                <>
                  <Save className='size-4' aria-hidden='true' />
                  Save Changes
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
