'use client'

import { useLocale, useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import {
  ArrowRight,
  CalendarDays,
  Clock3,
  Hourglass,
  MapPin,
} from 'lucide-react'

import { BloodGroupChip } from '@/components/shared/blood-group-label'
import { buttonVariants } from '@/components/ui/button'
import { getLocationDisplayName } from '@/features/auth/data/bangladesh-locations-bn'
import { formatClockTime, formatDate, formatDateTime } from '@/i18n/format'
import { cn } from '@/lib/utils'
import type { EmergencyDonationRequestRecord } from '@/types/donation'
import type { AppLocale } from '@/i18n/routing'

import { EmergencyUrgencyBadge } from './emergency-urgency-badge'

export function EmergencyRequestCard({
  request,
}: {
  request: EmergencyDonationRequestRecord
}) {
  const locale = useLocale() as AppLocale
  const t = useTranslations('EmergencyRequests.card')
  const location = getLocationDisplayName(
    request.upazila,
    request.district,
    locale
  )

  return (
    <article className='home-hover-lift home-reveal group flex h-full flex-col overflow-hidden rounded-2xl border border-border/80 bg-card hover:border-primary/40 motion-reduce:transform-none motion-reduce:transition-none'>
      <div className='public-donation-card-meta flex flex-wrap items-center justify-between gap-2 border-b border-border/70 px-5 py-4 sm:px-6'>
        <BloodGroupChip value={request.bloodGroup} locale={locale} />
        <EmergencyUrgencyBadge level={request.urgencyLevel} />
      </div>

      <div className='public-donation-card-body flex flex-1 flex-col p-5 sm:p-6'>
        <h3 className='font-heading text-lg font-semibold leading-snug text-foreground'>
          {request.recipientName}
        </h3>

        {location && (
          <p className='mt-2 flex items-start gap-2 text-sm text-muted-foreground'>
            <MapPin
              className='mt-0.5 size-4 shrink-0 text-primary'
              aria-hidden='true'
            />
            <span>{location}</span>
          </p>
        )}

        <dl className='mt-5 grid grid-cols-1 gap-3 border-t border-border/70 pt-4 text-sm sm:grid-cols-2'>
          <div>
            <dt className='flex items-center gap-2 text-xs font-medium text-muted-foreground'>
              <CalendarDays className='size-4 text-primary' aria-hidden='true' />
              {t('donationDate')}
            </dt>
            <dd className='mt-1.5 pl-6 font-medium text-foreground tabular-nums'>
              {formatDate(request.donationDate, locale)}
            </dd>
          </div>
          <div>
            <dt className='flex items-center gap-2 text-xs font-medium text-muted-foreground'>
              <Clock3 className='size-4 text-primary' aria-hidden='true' />
              {t('donationTime')}
            </dt>
            <dd className='mt-1.5 pl-6 font-medium text-foreground tabular-nums'>
              {formatClockTime(request.donationTime, locale)}
            </dd>
          </div>
          {request.expiresAt && (
            <div className='sm:col-span-2'>
              <dt className='flex items-center gap-2 text-xs font-medium text-muted-foreground'>
                <Hourglass className='size-4 text-primary' aria-hidden='true' />
                {t('expiresAt')}
              </dt>
              <dd className='mt-1.5 pl-6 font-medium text-foreground tabular-nums'>
                {formatDateTime(request.expiresAt, locale)}
              </dd>
            </div>
          )}
        </dl>

        <Link
          href={`/emergency-requests/${request.id}`}
          className={cn(
            buttonVariants({ variant: 'outline' }),
            'home-hover-button public-donation-card-action mt-6 w-full justify-center gap-2 border-primary/30 text-primary hover:bg-primary hover:text-primary-foreground dark:hover:bg-primary dark:hover:text-primary-foreground py-4.5'
          )}
        >
          {t('viewDetails')}
          <ArrowRight
            className='size-4 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none'
            aria-hidden='true'
          />
        </Link>
      </div>
    </article>
  )
}
