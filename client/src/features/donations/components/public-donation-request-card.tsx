import Link from 'next/link'
import { ArrowRight, CalendarDays, Clock3, MapPin } from 'lucide-react'

import { BloodGroupChip } from '@/components/shared/blood-group-label'
import { buttonVariants } from '@/components/ui/button'
import { RequestStatusBadge } from '@/features/dashboards/components/dashboard-shared'
import { API_TO_DISPLAY_STATUS } from '@/features/donations/types'
import type { PublicDonationRequestRecord } from '@/types/donation'
import { cn } from '@/lib/utils'

interface PublicDonationRequestCardProps {
  request: PublicDonationRequestRecord
}

export function PublicDonationRequestCard({
  request,
}: PublicDonationRequestCardProps) {
  const location = [request.upazila, request.district]
    .filter((part) => typeof part === 'string' && part.trim().length > 0)
    .join(', ')

  return (
    <article className='home-reveal home-hover-lift group flex h-full flex-col overflow-hidden rounded-2xl border border-border/80 bg-card hover:border-primary/40 motion-reduce:transform-none motion-reduce:transition-none'>
      <div className='public-donation-card-meta flex items-center justify-between gap-3 border-b border-border/70 px-5 py-4 sm:px-6'>
        <BloodGroupChip value={request.bloodGroup} />
        <RequestStatusBadge status={API_TO_DISPLAY_STATUS[request.status]} />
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
          {request.donationDate?.trim() && (
            <div>
              <dt className='flex items-center gap-2 text-xs font-medium text-muted-foreground'>
                <CalendarDays
                  className='size-4 text-primary'
                  aria-hidden='true'
                />
                Donation date
              </dt>
              <dd className='mt-1.5 pl-6 font-medium text-foreground tabular-nums'>
                {request.donationDate}
              </dd>
            </div>
          )}
          {request.donationTime?.trim() && (
            <div>
              <dt className='flex items-center gap-2 text-xs font-medium text-muted-foreground'>
                <Clock3 className='size-4 text-primary' aria-hidden='true' />
                Donation time
              </dt>
              <dd className='mt-1.5 pl-6 font-medium text-foreground tabular-nums'>
                {request.donationTime}
              </dd>
            </div>
          )}
        </dl>

        <Link
          href={`/donation-requests/${request.id}`}
          className={cn(
            buttonVariants({ variant: 'outline' }),
            'public-donation-card-action home-hover-button mt-6 w-full justify-center gap-2 border-primary/30 text-primary hover:bg-primary hover:text-primary-foreground dark:hover:bg-primary dark:hover:text-primary-foreground py-4.5'
          )}
        >
          View Details
          <ArrowRight
            className='size-4 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none'
            aria-hidden='true'
          />
        </Link>
      </div>
    </article>
  )
}
