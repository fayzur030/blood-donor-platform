'use client'

import { CheckCircle2, LoaderCircle, Trash2, XCircle } from 'lucide-react'
import { useTranslations } from 'next-intl'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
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
  const t = useTranslations('RequestWorkQueue.dialogs')
  const tStatus = useTranslations('Status.donationRequest')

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
                ? t('updateStatusTitle')
                : pendingStatusChange?.status === 'done'
                  ? t('markDoneTitle')
                  : t('cancelTitle')}
            </DialogTitle>
            <DialogDescription>
              {isVolunteerAllRequestsView && pendingStatusChange ? (
                t('updateStatusDescription', {
                  name: pendingStatusChange.request.recipientName,
                  from: tStatus(pendingStatusChange.request.status),
                  to: pendingStatusLabel ?? '',
                })
              ) : pendingStatusChange?.status === 'done' ? (
                t('markDoneDescription', {
                  name: pendingStatusChange.request.recipientName,
                })
              ) : (
                t('cancelDescription', {
                  name: pendingStatusChange?.request.recipientName ?? '',
                })
              )}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type='button' variant='outline' disabled={isUpdating} onClick={onCloseStatus}>
              {t('goBack')}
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
                ? t('updating')
                : isVolunteerAllRequestsView
                  ? t('setToStatus', { status: pendingStatusLabel ?? '' })
                  : pendingStatusChange?.status === 'done'
                    ? t('markAsDone')
                    : t('cancelRequest')}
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
                {t('deleteTitle')}
              </DialogTitle>
              <DialogDescription>
                {t('deleteDescription', {
                  name: deletingRequest?.recipientName ?? '',
                })}
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button type='button' variant='outline' disabled={isDeleting} onClick={onCloseDelete}>
                {t('keepRequest')}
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
                    {t('deleting')}
                  </>
                ) : (
                  <>
                    <Trash2 className='size-3.5' aria-hidden='true' />
                    {t('deleteRequest')}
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
