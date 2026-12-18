'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  ArrowRight,
  Clock,
  DollarSign,
  Droplets,
  RefreshCw,
} from 'lucide-react'

import { buttonVariants } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { cn } from '@/lib/utils'
import type { DonationRequestItem, DonationRequestStatus } from '../../types'
import { useDashboard } from '../dashboard-context'
import {
  EmptyState,
  RequestStatusBadge,
  StatCard,
} from '../dashboard-shared'
import { DashboardWelcome } from '../dashboard-welcome'

interface VolunteerDashboardHomeProps {
  totalFunding?: number
  requests?: DonationRequestItem[]
}

const STATUS_FILTERS: Array<'All' | DonationRequestStatus> = [
  'All',
  'Pending',
  'In Progress',
  'Done',
  'Canceled',
]

export function VolunteerDashboardHome({
  totalFunding = 0,
  requests = [],
}: VolunteerDashboardHomeProps) {
  const { user, profile } = useDashboard()
  const [selectedStatus, setSelectedStatus] = useState<
    'All' | DonationRequestStatus
  >('All')

  const filteredRequests =
    selectedStatus === 'All'
      ? requests
      : requests.filter((r) => r.status === selectedStatus)

  const pendingCount = requests.filter((r) => r.status === 'Pending').length
  const inProgressCount = requests.filter(
    (r) => r.status === 'In Progress'
  ).length

  return (
    <div className='space-y-6'>
      <DashboardWelcome
        userName={user?.name ?? 'Volunteer'}
        role='volunteer'
        profile={profile}
        action={
          <Link
            href='/dashboard/volunteer/all-blood-donation-request'
            className={cn(
              buttonVariants({ variant: 'default', size: 'lg' }),
              'h-11 gap-2 rounded-lg px-5 font-medium'
            )}
          >
            <Droplets className='size-4' aria-hidden='true' />
            All Donation Requests
          </Link>
        }
      />

      {/* Volunteer Statistics Row (includes required Total Funding) */}
      <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4'>
        <StatCard
          title='Total Funding'
          value={`$${totalFunding.toLocaleString('en-US', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}`}
          description='Verified platform contributions'
          icon={DollarSign}
          tone='secondary'
        />
        <StatCard
          title='Total Requests'
          value={requests.length}
          description='All blood donation requests'
          icon={Droplets}
          tone='primary'
        />
        <StatCard
          title='Pending Review'
          value={pendingCount}
          description='Waiting for donor match'
          icon={Clock}
          tone='amber'
        />
        <StatCard
          title='In Progress'
          value={inProgressCount}
          description='Active donor coordination'
          icon={RefreshCw}
          tone='neutral'
        />
      </div>

      {/* Request Work Queue */}
      <Card className='border-border/80 bg-card shadow-none'>
        <CardHeader className='flex flex-col justify-between gap-4 border-b border-border/60 pb-4 sm:flex-row sm:items-center'>
          <div>
            <CardTitle className='font-heading text-lg font-semibold'>
              Donation Request Queue
            </CardTitle>
            <CardDescription>
              Monitor blood donation requests and update request statuses.
            </CardDescription>
          </div>

          <div className='flex flex-wrap items-center gap-1.5'>
            {STATUS_FILTERS.map((status) => (
              <button
                key={status}
                type='button'
                onClick={() => setSelectedStatus(status)}
                className={cn(
                  'rounded-full border px-3 py-1 text-xs font-medium transition-colors',
                  selectedStatus === status
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground'
                )}
              >
                {status}
              </button>
            ))}
          </div>
        </CardHeader>

        <CardContent className='pt-5'>
          {filteredRequests.length === 0 ? (
            <EmptyState
              icon={Droplets}
              title='No donation requests in queue'
              description={
                selectedStatus === 'All'
                  ? 'Blood donation requests submitted by donors will appear here for status coordination.'
                  : `There are currently no requests with "${selectedStatus}" status.`
              }
              action={
                <Link
                  href='/dashboard/volunteer/all-blood-donation-request'
                  className={cn(
                    buttonVariants({ variant: 'outline', size: 'sm' }),
                    'gap-1.5'
                  )}
                >
                  <span>Open Requests View</span>
                  <ArrowRight className='size-3.5' aria-hidden='true' />
                </Link>
              }
            />
          ) : (
            <div className='overflow-x-auto'>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Recipient</TableHead>
                    <TableHead>Blood Group</TableHead>
                    <TableHead>Location</TableHead>
                    <TableHead>Date & Time</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredRequests.slice(0, 6).map((req) => (
                    <TableRow key={req.id}>
                      <TableCell className='font-medium'>
                        {req.recipientName}
                      </TableCell>
                      <TableCell className='font-heading font-semibold text-primary'>
                        {req.bloodGroup}
                      </TableCell>
                      <TableCell className='text-muted-foreground'>
                        {req.upazila}, {req.district}
                      </TableCell>
                      <TableCell className='tabular-nums text-muted-foreground'>
                        {req.donationDate} • {req.donationTime}
                      </TableCell>
                      <TableCell>
                        <RequestStatusBadge status={req.status} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
