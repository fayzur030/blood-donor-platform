'use client'

import type { ReactNode } from 'react'
import { Calendar, MapPin } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'

import { BloodGroupChip } from '@/components/shared/blood-group-label'
import { RequestStatusBadge } from '@/features/dashboards/components/dashboard-shared'
import { getLocationDisplayName } from '@/features/auth/data/bangladesh-locations-bn'
import { formatClockTime, formatDate } from '@/i18n/format'
import { resolveAppLocale } from '@/i18n/locales'
import { API_TO_DISPLAY_STATUS } from '@/features/donations/types'
import { cn } from '@/lib/utils'
import type { DonationRequestRecord, DonationRequestStatus } from '@/types/donation'

interface MobileDonationRequestCardProps {
  request: DonationRequestRecord
  displayStatus: DonationRequestStatus
  actions: ReactNode
  animated: boolean
}

function MobileDonationRequestCard({
  request,
  displayStatus,
  actions,
  animated,
}: MobileDonationRequestCardProps) {
  const t = useTranslations('RequestWorkQueue')
  const locale = resolveAppLocale(useLocale())

  return (
    <li
      className={cn(
        'rounded-xl border border-border/80 border-l-4 bg-background/60 p-4 transition-[border-color,box-shadow,transform] duration-200',
        animated && 'home-reveal home-hover-lift',
        displayStatus === 'Pending' && 'border-l-status-pending-fg',
        displayStatus === 'inprogress' && 'border-l-status-inprogress-fg',
        displayStatus === 'Done' && 'border-l-status-done-fg',
        displayStatus === 'Canceled' && 'border-l-status-canceled-fg'
      )}
    >
      <article aria-labelledby={`mobile-request-${request.id}-recipient`}>
        <div className='flex items-start justify-between gap-3'>
          <div className='min-w-0'>
            <h3
              id={`mobile-request-${request.id}-recipient`}
              className='break-words font-heading text-base font-semibold text-foreground'
            >
              {request.recipientName}
            </h3>
            <p className='mt-0.5 break-words text-xs text-muted-foreground'>
              {request.hospitalName}
            </p>
          </div>
          <RequestStatusBadge status={displayStatus} />
        </div>

        <dl className='mt-3 grid grid-cols-1 gap-3 text-xs sm:grid-cols-2'>
          <div>
            <dt className='text-muted-foreground'>{t('bloodGroupLabel')}</dt>
            <dd className='mt-1'>
              <BloodGroupChip value={request.bloodGroup} locale={locale} />
            </dd>
          </div>
          <div>
            <dt className='text-muted-foreground'>{t('colDateTime')}</dt>
            <dd className='mt-1 inline-flex items-center gap-1 text-foreground tabular-nums'>
              <Calendar className='size-3.5 shrink-0 text-muted-foreground' aria-hidden='true' />
              {t('dateAtTime', {
                date: formatDate(request.donationDate, locale),
                time: formatClockTime(request.donationTime, locale),
              })}
            </dd>
          </div>
          <div className='sm:col-span-2'>
            <dt className='text-muted-foreground'>{t('colLocation')}</dt>
            <dd className='mt-1 inline-flex items-start gap-1 text-foreground'>
              <MapPin className='mt-0.5 size-3.5 shrink-0 text-muted-foreground' aria-hidden='true' />
              <span>
                {getLocationDisplayName(request.upazila, request.district, locale)}
              </span>
            </dd>
          </div>
          <div className='sm:col-span-2'>
            <dt className='text-muted-foreground'>{t('colFullAddress')}</dt>
            <dd className='mt-1 break-words text-foreground'>
              {request.fullAddress}
            </dd>
          </div>
        </dl>

        {actions}
      </article>
    </li>
  )
}

interface RequestWorkQueueMobileProps {
  requests: DonationRequestRecord[]
  isRefreshing: boolean
  renderActions: (request: DonationRequestRecord) => ReactNode
  animated?: boolean
}

export function RequestWorkQueueMobile({
  requests,
  isRefreshing,
  renderActions,
  animated = false,
}: RequestWorkQueueMobileProps) {
  const t = useTranslations('RequestWorkQueue')

  return (
    <ul
      className={cn(
        'space-y-3 transition-opacity md:hidden',
        animated && 'home-reveal-stagger',
        isRefreshing && 'opacity-60'
      )}
      aria-label={t('mobileCardsAria')}
    >
      {requests.map((request) => (
        <MobileDonationRequestCard
          key={request.id}
          request={request}
          displayStatus={API_TO_DISPLAY_STATUS[request.status]}
          actions={renderActions(request)}
          animated={animated}
        />
      ))}
    </ul>
  )
}
