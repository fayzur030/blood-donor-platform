'use client'

import { useLocale, useTranslations } from 'next-intl'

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
import { getLocationDisplayName } from '@/features/auth/data/bangladesh-locations-bn'
import { formatClockTime, formatDate } from '@/i18n/format'
import { resolveAppLocale } from '@/i18n/locales'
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
  const t = useTranslations('RequestWorkQueue.viewDialog')
  const tQueue = useTranslations('RequestWorkQueue')
  const tCommon = useTranslations('Dashboard.common')
  const locale = resolveAppLocale(useLocale())
  const locationText = getLocationDisplayName(
    request.upazila,
    request.district,
    locale
  )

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
            {t('title')}
          </DialogTitle>
          <DialogDescription>
            {t('description', { name: request.recipientName })}
          </DialogDescription>
        </DialogHeader>

        <div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
          <div className='space-y-1'>
            <p className='text-xs font-medium text-muted-foreground'>
              {t('recipient')}
            </p>
            <p className='text-sm font-semibold text-foreground'>
              {request.recipientName}
            </p>
          </div>

          <div className='space-y-1'>
            <p className='text-xs font-medium text-muted-foreground'>
              {t('bloodGroup')}
            </p>
            <BloodGroupChip value={request.bloodGroup} locale={locale} />
          </div>

          <div className='space-y-1'>
            <p className='text-xs font-medium text-muted-foreground'>{t('status')}</p>
            <RequestStatusBadge
              status={API_TO_DISPLAY_STATUS[request.status]}
            />
          </div>

          <div className='space-y-1'>
            <p className='text-xs font-medium text-muted-foreground'>
              {t('dateTime')}
            </p>
            <p className='text-sm text-foreground tabular-nums'>
              {tQueue('dateAtTime', {
                date: formatDate(request.donationDate, locale),
                time: formatClockTime(request.donationTime, locale),
              })}
            </p>
          </div>

          <div className='space-y-1 sm:col-span-2'>
            <p className='text-xs font-medium text-muted-foreground'>
              {t('hospital')}
            </p>
            <p className='text-sm text-foreground'>{request.hospitalName}</p>
          </div>

          <div className='space-y-1 sm:col-span-2'>
            <p className='text-xs font-medium text-muted-foreground'>
              {t('location')}
            </p>
            <p className='text-sm text-foreground'>
              {locationText ? `${request.fullAddress}, ${locationText}` : request.fullAddress}
            </p>
          </div>

          <div className='space-y-1 sm:col-span-2'>
            <p className='text-xs font-medium text-muted-foreground'>
              {t('requestMessage')}
            </p>
            <p className='whitespace-pre-line break-words text-sm text-muted-foreground'>
              {request.requestMessage}
            </p>
          </div>
        </div>

        <DialogFooter>
          <Button type='button' variant='outline' onClick={onClose}>
            {tCommon('close')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
