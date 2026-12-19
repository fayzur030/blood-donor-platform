'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  AlertCircle,
  ArrowRight,
  Clock,
  DollarSign,
  Droplets,
  RefreshCw,
} from 'lucide-react'

import { Button, buttonVariants } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { API_TO_DISPLAY_STATUS } from '@/features/donations/types'
import { cn } from '@/lib/utils'
import {
  VolunteerDashboardApiError,
  getVolunteerDashboard,
  type VolunteerDashboardData,
} from '../../services/volunteer-dashboard'
import { useDashboard } from '../dashboard-context'
import {
  EmptyState,
  RequestStatusBadge,
  StatCard,
} from '../dashboard-shared'
import { DashboardWelcome } from '../dashboard-welcome'

export function VolunteerDashboardHome() {
  const { user, profile } = useDashboard()
  const [dashboard, setDashboard] = useState<VolunteerDashboardData | null>(
    null
  )
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    let isActive = true

    getVolunteerDashboard(controller.signal)
      .then((result) => {
        if (!isActive) return
        setDashboard(result)
      })
      .catch((requestError: unknown) => {
        if (
          !isActive ||
          (requestError instanceof DOMException &&
            requestError.name === 'AbortError')
        ) {
          return
        }

        setError(
          requestError instanceof VolunteerDashboardApiError
            ? requestError.message
            : 'Volunteer dashboard data could not be loaded. Please try again.'
        )
      })
      .finally(() => {
        if (isActive) setIsLoading(false)
      })

    return () => {
      isActive = false
      controller.abort()
    }
  }, [reloadKey])

  function reloadDashboard() {
    setIsLoading(true)
    setError(null)
    setReloadKey((key) => key + 1)
  }

  const recentRequests = dashboard?.recentRequests ?? []
  const statsUnavailable = Boolean(error)

  function formatCount(value: number | undefined) {
    if (statsUnavailable) return 'Unavailable'
    if (!dashboard || value === undefined) return 'Loading…'
    return value.toLocaleString()
  }

  const totalFundingValue = statsUnavailable
    ? 'Unavailable'
    : dashboard
      ? dashboard.totalFunding === null
        ? 'Unavailable'
        : `$${dashboard.totalFunding.toLocaleString('en-US', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}`
      : 'Loading…'

  const totalFundingDescription =
    statsUnavailable || dashboard?.totalFunding === null
      ? 'Funding records are not implemented yet.'
      : dashboard
        ? 'Verified platform contributions'
        : 'Loading funding status…'

  return (
    <div className='space-y-6'>
      <DashboardWelcome
        userName={user?.name ?? 'Volunteer'}
        role='volunteer'
        profile={profile}
        action={
          <Link
            href='/dashboard/all-blood-donation-requests'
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

      {/* Volunteer Statistics Row */}
      <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4'>
        <StatCard
          title='Total Funding'
          value={totalFundingValue}
          description={totalFundingDescription}
          icon={DollarSign}
          tone='secondary'
        />
        <StatCard
          title='Total Requests'
          value={formatCount(dashboard?.totalRequests)}
          description='All blood donation requests'
          icon={Droplets}
          tone='primary'
        />
        <StatCard
          title='Pending Review'
          value={formatCount(dashboard?.pendingReview)}
          description='Waiting for donor match'
          icon={Clock}
          tone='amber'
        />
        <StatCard
          title='In Progress'
          value={formatCount(dashboard?.inProgress)}
          description='Active donor coordination'
          icon={RefreshCw}
          tone='neutral'
        />
      </div>

      {/* Recent Requests */}
      <Card className='border-border/80 bg-card shadow-none'>
        <CardHeader className='flex flex-col justify-between gap-4 border-b border-border/60 pb-4 sm:flex-row sm:items-center'>
          <div>
            <CardTitle className='font-heading text-lg font-semibold'>
              Recent Requests
            </CardTitle>
            <CardDescription>
              The latest blood donation requests across the platform.
            </CardDescription>
          </div>

          <Link
            href='/dashboard/all-blood-donation-requests'
            className={cn(
              buttonVariants({ variant: 'ghost', size: 'sm' }),
              'gap-1.5 self-start text-primary hover:text-primary sm:self-auto'
            )}
          >
            <span>View all</span>
            <ArrowRight className='size-3.5' aria-hidden='true' />
          </Link>
        </CardHeader>

        <CardContent className='pt-5' aria-busy={isLoading}>
          {isLoading && !dashboard ? (
            <div
              role='status'
              aria-live='polite'
              aria-label='Loading recent donation requests'
              className='space-y-3'
            >
              {[0, 1, 2].map((item) => (
                <div
                  key={item}
                  className='rounded-xl border border-border/80 bg-background/60 p-4'
                >
                  <div className='space-y-2.5'>
                    <Skeleton className='h-4 w-44' />
                    <Skeleton className='h-3 w-full max-w-md' />
                    <Skeleton className='h-3 w-32' />
                  </div>
                </div>
              ))}
            </div>
          ) : error ? (
            <div
              role='alert'
              className='flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/25 px-6 py-10 text-center'
            >
              <span
                className='flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive'
                aria-hidden='true'
              >
                <AlertCircle className='size-5' strokeWidth={1.75} />
              </span>
              <h3 className='mt-4 font-heading text-base font-semibold text-foreground'>
                Could not load volunteer dashboard
              </h3>
              <p className='mt-1.5 max-w-[44ch] text-body-sm text-muted-foreground'>
                {error}
              </p>
              <Button
                type='button'
                variant='outline'
                size='sm'
                onClick={reloadDashboard}
                className='mt-5 gap-2'
              >
                <RefreshCw className='size-3.5' aria-hidden='true' />
                Try Again
              </Button>
            </div>
          ) : recentRequests.length === 0 ? (
            <EmptyState
              icon={Droplets}
              title='No donation requests in queue'
              description='Blood donation requests submitted by donors will appear here for status coordination.'
              action={
                <Link
                  href='/dashboard/all-blood-donation-requests'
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
            <div
              className={cn(
                'overflow-x-auto transition-opacity',
                isLoading && 'opacity-60'
              )}
            >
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
                  {recentRequests.map((req) => (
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
                      <TableCell className='text-muted-foreground tabular-nums'>
                        {req.donationDate} • {req.donationTime}
                      </TableCell>
                      <TableCell>
                        <RequestStatusBadge
                          status={API_TO_DISPLAY_STATUS[req.status]}
                        />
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
