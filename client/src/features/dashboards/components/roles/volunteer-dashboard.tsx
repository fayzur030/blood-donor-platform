'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  AlertCircle,
  Clock,
  DollarSign,
  Droplets,
  RefreshCw,
} from 'lucide-react'

import { Button, buttonVariants } from '@/components/ui/button'
import { RequestWorkQueue } from '@/features/donations/components/request-work-queue'
import { cn } from '@/lib/utils'
import {
  VolunteerDashboardApiError,
  getVolunteerDashboard,
  type VolunteerDashboardData,
} from '../../services/volunteer-dashboard'
import { useDashboard } from '../dashboard-context'
import { StatCard } from '../dashboard-shared'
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
      ? 'No verified funding records are available yet.'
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
            href='/dashboard/all-blood-donation-request'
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

      {error && (
        <div
          role='alert'
          className='flex flex-col gap-4 rounded-xl border border-destructive/30 bg-destructive/5 p-5 sm:flex-row sm:items-center sm:justify-between'
        >
          <div className='flex items-start gap-3'>
            <span
              className='flex size-9 shrink-0 items-center justify-center rounded-full bg-destructive/10 text-destructive'
              aria-hidden='true'
            >
              <AlertCircle className='size-4' strokeWidth={1.75} />
            </span>
            <div>
              <h2 className='font-heading text-base font-semibold text-foreground'>
                Could not load dashboard statistics
              </h2>
              <p className='mt-1 text-body-sm text-muted-foreground'>
                {error}
              </p>
            </div>
          </div>
          <Button
            type='button'
            variant='outline'
            size='sm'
            onClick={reloadDashboard}
            className='gap-2 self-start sm:self-auto'
          >
            <RefreshCw className='size-3.5' aria-hidden='true' />
            Try Again
          </Button>
        </div>
      )}

      {/* Volunteer Statistics Row */}
      <div
        className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4'
        aria-busy={isLoading}
      >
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

      <RequestWorkQueue onStatusChanged={reloadDashboard} />
    </div>
  )
}
