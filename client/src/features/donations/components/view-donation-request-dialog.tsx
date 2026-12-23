'use client'

import { BloodGroupChip } from '@/components/shared/blood-group-label'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  RequestStatusBadge,
} from '@/features/dashboards/components/dashboard-shared'
import { API_TO_DISPLAY_STATUS } from '@/features/donations/types'
import type { DonationRequestRecord } from '@/types/donation'

interface ViewDonationRequestDialogProps {
  request: DonationRequestRecord
  onClose: () => void
}

export function ViewDonationRequestDialog({
  request,
  onClose,
}: ViewDonationRequestDialogProps) {
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
    >
      <DialogContent className='max-h-[90dvh] overflow-x-hidden overflow-y-auto overscroll-contain sm:max-w-lg'>
        <DialogHeader>
          <DialogTitle className='font-heading text-lg font-semibold'>
            Donation Request Details
          </DialogTitle>
          <DialogDescription>
            Full details for the request for {request.recipientName}.
          </DialogDescription>
        </DialogHeader>

        <div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
          <div className='space-y-1'>
            <p className='text-xs font-medium text-muted-foreground'>
              Recipient
            </p>
            <p className='text-sm font-semibold text-foreground'>
              {request.recipientName}
            </p>
          </div>

          <div className='space-y-1'>
            <p className='text-xs font-medium text-muted-foreground'>
              Blood Group
            </p>
            <BloodGroupChip value={request.bloodGroup} />
          </div>

          <div className='space-y-1'>
            <p className='text-xs font-medium text-muted-foreground'>Status</p>
            <RequestStatusBadge
              status={API_TO_DISPLAY_STATUS[request.status]}
            />
          </div>

          <div className='space-y-1'>
            <p className='text-xs font-medium text-muted-foreground'>
              Date &amp; Time
            </p>
            <p className='text-sm text-foreground tabular-nums'>
              {request.donationDate} at {request.donationTime}
            </p>
          </div>

          <div className='space-y-1 sm:col-span-2'>
            <p className='text-xs font-medium text-muted-foreground'>
              Hospital
            </p>
            <p className='text-sm text-foreground'>{request.hospitalName}</p>
          </div>

          <div className='space-y-1 sm:col-span-2'>
            <p className='text-xs font-medium text-muted-foreground'>
              Location
            </p>
            <p className='text-sm text-foreground'>
              {request.fullAddress}, {request.upazila}, {request.district}
            </p>
          </div>

          <div className='space-y-1 sm:col-span-2'>
            <p className='text-xs font-medium text-muted-foreground'>
              Request Message
            </p>
            <p className='whitespace-pre-line break-words text-sm text-muted-foreground'>
              {request.requestMessage}
            </p>
          </div>
        </div>

        <DialogFooter>
          <Button type='button' variant='outline' onClick={onClose}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
