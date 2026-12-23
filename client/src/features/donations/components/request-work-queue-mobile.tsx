import type { ReactNode } from 'react'
import { Calendar, MapPin } from 'lucide-react'

import { BloodGroupChip } from '@/components/shared/blood-group-label'
import { RequestStatusBadge } from '@/features/dashboards/components/dashboard-shared'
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
            <dt className='text-muted-foreground'>Blood group</dt>
            <dd className='mt-1'>
              <BloodGroupChip value={request.bloodGroup} />
            </dd>
          </div>
          <div>
            <dt className='text-muted-foreground'>Date &amp; time</dt>
            <dd className='mt-1 inline-flex items-center gap-1 text-foreground tabular-nums'>
              <Calendar className='size-3.5 shrink-0 text-muted-foreground' aria-hidden='true' />
              {request.donationDate} at {request.donationTime}
            </dd>
          </div>
          <div className='sm:col-span-2'>
            <dt className='text-muted-foreground'>Location</dt>
            <dd className='mt-1 inline-flex items-start gap-1 text-foreground'>
              <MapPin className='mt-0.5 size-3.5 shrink-0 text-muted-foreground' aria-hidden='true' />
              <span>
                {request.district}, {request.upazila}
              </span>
            </dd>
          </div>
          <div className='sm:col-span-2'>
            <dt className='text-muted-foreground'>Full address</dt>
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
  return (
    <ul
      className={cn(
        'space-y-3 transition-opacity md:hidden',
        animated && 'home-reveal-stagger',
        isRefreshing && 'opacity-60'
      )}
      aria-label='Donation request work queue cards'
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
