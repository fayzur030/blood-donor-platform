'use client'

import type { ReactNode } from 'react'
import { Calendar, MapPin } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'

import { BloodGroupChip } from '@/components/shared/blood-group-label'
import { RequestStatusBadge } from '@/features/dashboards/components/dashboard-shared'
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { getLocationDisplayName } from '@/features/auth/data/bangladesh-locations-bn'
import { formatClockTime, formatDate } from '@/i18n/format'
import { resolveAppLocale } from '@/i18n/locales'
import { cn } from '@/lib/utils'
import { API_TO_DISPLAY_STATUS } from '@/features/donations/types'
import type { DonationRequestRecord } from '@/types/donation'

function DesktopDonationRequestRow({
  request,
  actions,
  animated,
}: {
  request: DonationRequestRecord
  actions: ReactNode
  animated: boolean
}) {
  const locale = resolveAppLocale(useLocale())

  return (
    <TableRow className={animated ? 'home-reveal' : undefined}>
      <TableCell className='pl-0 align-top'>
        <span className='font-heading text-sm font-semibold text-foreground'>
          {request.recipientName}
        </span>
      </TableCell>
      <TableCell className='align-top'>
        <BloodGroupChip value={request.bloodGroup} locale={locale} />
      </TableCell>
      <TableCell className='whitespace-normal align-top'>
        <p className='font-medium text-foreground'>{request.hospitalName}</p>
      </TableCell>
      <TableCell className='whitespace-normal align-top'>
        <p className='inline-flex items-start gap-1 text-xs text-muted-foreground'>
          <MapPin className='mt-0.5 size-3.5 shrink-0' aria-hidden='true' />
          <span>
            {getLocationDisplayName(request.upazila, request.district, locale)}
          </span>
        </p>
      </TableCell>
      <TableCell className='whitespace-normal align-top'>
        <p className='text-xs text-muted-foreground'>{request.fullAddress}</p>
      </TableCell>
      <TableCell className='align-top'>
        <span className='inline-flex items-center gap-1 text-xs text-muted-foreground tabular-nums'>
          <Calendar className='size-3.5 shrink-0' aria-hidden='true' />
          {formatDate(request.donationDate, locale)}
        </span>
      </TableCell>
      <TableCell className='align-top'>
        <span className='text-xs text-muted-foreground tabular-nums'>
          {formatClockTime(request.donationTime, locale)}
        </span>
      </TableCell>
      <TableCell className='align-top'>
        <RequestStatusBadge status={API_TO_DISPLAY_STATUS[request.status]} />
      </TableCell>
      <TableCell className='pr-0 align-top'>
        <div className='flex justify-end'>{actions}</div>
      </TableCell>
    </TableRow>
  )
}

interface RequestWorkQueueTableProps {
  requests: DonationRequestRecord[]
  isRefreshing: boolean
  renderActions: (request: DonationRequestRecord) => ReactNode
  animated?: boolean
}

export function RequestWorkQueueTable({
  requests,
  isRefreshing,
  renderActions,
  animated = false,
}: RequestWorkQueueTableProps) {
  const t = useTranslations('RequestWorkQueue')

  return (
    <div
      className={cn(
        'hidden overflow-x-auto transition-opacity md:block',
        isRefreshing && 'opacity-60'
      )}
    >
      <Table aria-label={t('tableAria')}>
        <TableCaption className='sr-only'>
          {t('tableCaption')}
        </TableCaption>
        <TableHeader>
          <TableRow className='hover:bg-transparent'>
            <TableHead scope='col' className='pl-0'>{t('colRecipient')}</TableHead>
            <TableHead scope='col'>{t('colBloodGroup')}</TableHead>
            <TableHead scope='col'>{t('colHospital')}</TableHead>
            <TableHead scope='col'>{t('colLocation')}</TableHead>
            <TableHead scope='col'>{t('colFullAddress')}</TableHead>
            <TableHead scope='col'>{t('colDonationDate')}</TableHead>
            <TableHead scope='col'>{t('colDonationTime')}</TableHead>
            <TableHead scope='col'>{t('colStatus')}</TableHead>
            <TableHead scope='col' className='pr-0 text-right'>{t('colActions')}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody className={animated ? 'home-reveal-stagger' : undefined}>
          {requests.map((request) => (
            <DesktopDonationRequestRow
              key={request.id}
              request={request}
              actions={renderActions(request)}
              animated={animated}
            />
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
