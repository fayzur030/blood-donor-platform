import { CheckCircle2, LoaderCircle, Trash2, XCircle } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { API_TO_DISPLAY_STATUS } from '@/features/donations/types'
import type { DonationRequestRecord } from '@/types/donation'
import type { PendingStatusChange } from './request-work-queue-types'

interface RequestWorkQueueDialogsProps {
  pendingStatusChange: PendingStatusChange | null
  deletingRequest: DonationRequestRecord | null
  pendingStatusLabel: string | null
  isVolunteerAllRequestsView: boolean
  isUpdating: boolean
  isDeleting: boolean
  canManageRequests: boolean
  onCloseStatus: () => void
  onConfirmStatus: () => void
  onCloseDelete: () => void
  onConfirmDelete: () => void
}

export function RequestWorkQueueDialogs({
  pendingStatusChange,
  deletingRequest,
  pendingStatusLabel,
  isVolunteerAllRequestsView,
  isUpdating,
  isDeleting,
  canManageRequests,
  onCloseStatus,
  onConfirmStatus,
  onCloseDelete,
  onConfirmDelete,
}: RequestWorkQueueDialogsProps) {
  return (
    <>
      <Dialog
        open={Boolean(pendingStatusChange)}
        onOpenChange={(open) => {
          if (!open && !isUpdating) onCloseStatus()
        }}
      >
        <DialogContent className='max-h-[90dvh] overflow-x-hidden overflow-y-auto overscroll-contain' showCloseButton={false}>
          <DialogHeader>
            <DialogTitle className='font-heading text-base font-semibold'>
              {isVolunteerAllRequestsView
                ? 'Update Donation Request Status'
                : pendingStatusChange?.status === 'done'
                  ? 'Mark Request as Done'
                  : 'Cancel Donation Request'}
            </DialogTitle>
            <DialogDescription>
              {isVolunteerAllRequestsView && pendingStatusChange ? (
                <>
                  Change the request for {pendingStatusChange.request.recipientName} from{' '}
                  {API_TO_DISPLAY_STATUS[pendingStatusChange.request.status]} to {pendingStatusLabel}?
                </>
              ) : pendingStatusChange?.status === 'done' ? (
                <>
                  Mark the donation request for {pendingStatusChange.request.recipientName} as Done? This
                  updates the in-progress request to Done and cannot be undone here.
                </>
              ) : (
                <>
                  Cancel the donation request for {pendingStatusChange?.request.recipientName}? This updates
                  the in-progress request to Canceled and cannot be undone here.
                </>
              )}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type='button' variant='outline' disabled={isUpdating} onClick={onCloseStatus}>
              Go Back
            </Button>
            <Button
              type='button'
              variant={pendingStatusChange?.status === 'canceled' ? 'destructive' : 'default'}
              className='gap-1.5'
              disabled={isUpdating}
              aria-busy={isUpdating}
              onClick={onConfirmStatus}
            >
              {isUpdating ? (
                <LoaderCircle className='size-3.5 animate-spin' aria-hidden='true' />
              ) : pendingStatusChange?.status !== 'canceled' ? (
                <CheckCircle2 className='size-3.5' aria-hidden='true' />
              ) : (
                <XCircle className='size-3.5' aria-hidden='true' />
              )}
              {isUpdating
                ? 'Updating…'
                : isVolunteerAllRequestsView
                  ? `Set to ${pendingStatusLabel}`
                  : pendingStatusChange?.status === 'done'
                    ? 'Mark as Done'
                    : 'Cancel Request'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {canManageRequests && (
        <Dialog
          open={Boolean(deletingRequest)}
          onOpenChange={(open) => {
            if (!open && !isDeleting) onCloseDelete()
          }}
        >
          <DialogContent className='max-h-[90dvh] overflow-x-hidden overflow-y-auto overscroll-contain' showCloseButton={false}>
            <DialogHeader>
              <DialogTitle className='font-heading text-base font-semibold'>
                Delete Donation Request
              </DialogTitle>
              <DialogDescription>
                Are you sure you want to delete the request for {deletingRequest?.recipientName}? This action
                cannot be undone.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button type='button' variant='outline' disabled={isDeleting} onClick={onCloseDelete}>
                Keep Request
              </Button>
              <Button
                type='button'
                variant='destructive'
                className='gap-1.5'
                disabled={isDeleting}
                aria-busy={isDeleting}
                onClick={onConfirmDelete}
              >
                {isDeleting ? (
                  <>
                    <LoaderCircle className='size-3.5 animate-spin' aria-hidden='true' />
                    Deleting…
                  </>
                ) : (
                  <>
                    <Trash2 className='size-3.5' aria-hidden='true' />
                    Delete Request
                  </>
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </>
  )
}
