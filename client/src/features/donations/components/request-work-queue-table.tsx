import type { ReactNode } from 'react'
import { Calendar, MapPin } from 'lucide-react'

import { BloodGroupChip } from '@/components/shared/blood-group-label'
import { RequestStatusBadge } from '@/features/dashboards/components/dashboard-shared'
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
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
  return (
    <TableRow className={animated ? 'home-reveal' : undefined}>
      <TableCell className='pl-0 align-top'>
        <span className='font-heading text-sm font-semibold text-foreground'>
          {request.recipientName}
        </span>
      </TableCell>
      <TableCell className='align-top'>
        <BloodGroupChip value={request.bloodGroup} />
      </TableCell>
      <TableCell className='whitespace-normal align-top'>
        <p className='font-medium text-foreground'>{request.hospitalName}</p>
      </TableCell>
      <TableCell className='whitespace-normal align-top'>
        <p className='inline-flex items-start gap-1 text-xs text-muted-foreground'>
          <MapPin className='mt-0.5 size-3.5 shrink-0' aria-hidden='true' />
          <span>
            {request.district}, {request.upazila}
          </span>
        </p>
      </TableCell>
      <TableCell className='whitespace-normal align-top'>
        <p className='text-xs text-muted-foreground'>{request.fullAddress}</p>
      </TableCell>
      <TableCell className='align-top'>
        <span className='inline-flex items-center gap-1 text-xs text-muted-foreground tabular-nums'>
          <Calendar className='size-3.5 shrink-0' aria-hidden='true' />
          {request.donationDate}
        </span>
      </TableCell>
      <TableCell className='align-top'>
        <span className='text-xs text-muted-foreground tabular-nums'>
          {request.donationTime}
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
  return (
    <div
      className={cn(
        'hidden overflow-x-auto transition-opacity md:block',
        isRefreshing && 'opacity-60'
      )}
    >
      <Table aria-label='Blood donation request work queue'>
        <TableCaption className='sr-only'>
          Blood donation requests with status, location, donation date, donation
          time, and allowed status actions.
        </TableCaption>
        <TableHeader>
          <TableRow className='hover:bg-transparent'>
            <TableHead scope='col' className='pl-0'>Recipient</TableHead>
            <TableHead scope='col'>Blood Group</TableHead>
            <TableHead scope='col'>Hospital Name</TableHead>
            <TableHead scope='col'>Location</TableHead>
            <TableHead scope='col'>Full Address</TableHead>
            <TableHead scope='col'>Donation Date</TableHead>
            <TableHead scope='col'>Donation Time</TableHead>
            <TableHead scope='col'>Status</TableHead>
            <TableHead scope='col' className='pr-0 text-right'>Actions</TableHead>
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
