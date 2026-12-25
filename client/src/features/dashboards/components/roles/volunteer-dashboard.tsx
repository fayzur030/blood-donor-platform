'use client'

import { useEffect, useState } from 'react'
import { Link } from '@/i18n/navigation'
import {
  AlertCircle,
  ArrowRight,
  DollarSign,
  Droplets,
  RefreshCw,
  UserCircle,
  Users,
  Wallet,
} from 'lucide-react'

import { Button, buttonVariants } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { cn } from '@/lib/utils'
import { FundingCheckoutDialog } from '@/features/funding/components/funding-checkout-dialog'
import { RequestWorkQueue } from '@/features/donations/components/request-work-queue'
import {
  VolunteerDashboardApiError,
  getVolunteerDashboard,
} from '../../services/volunteer-dashboard'
import type { VolunteerDashboardData } from '@/types/dashboard'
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

  const totalFundingValue = error
    ? 'Unavailable'
    : dashboard
      ? dashboard.totalFunding === null
        ? 'Unavailable'
        : `৳${dashboard.totalFunding.toLocaleString('en-US', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}`
      : 'Unavailable'

  const totalFundingDescription = dashboard
    ? dashboard.totalFunding === null
      ? 'Funding totals will be available when the funding module is implemented.'
      : 'Verified platform contributions'
    : error
      ? 'Funding totals are unavailable.'
      : 'Loading funding status…'

  const totalDonationRequestsValue = error
    ? 'Unavailable'
    : dashboard
      ? dashboard.totalDonationRequests.toLocaleString()
      : 'Unavailable'

  return (
    <div className='space-y-6'>
      <DashboardWelcome
        userName={user?.name ?? 'Volunteer'}
        role='volunteer'
        profile={profile}
        action={
          <div className='flex flex-wrap gap-3'>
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
            <FundingCheckoutDialog
              trigger={
                <Button
                  className={cn(
                    buttonVariants({ variant: 'default', size: 'lg' }),
                    'h-11 gap-2 rounded-lg px-5 font-medium'
                  )}
                >
                  <Wallet className='size-4' aria-hidden='true' />
                  Give Fund
                </Button>
              }
            />
          </div>
        }
      />

      {error && (
        <div
          role='alert'
          className='flex flex-col gap-4 rounded-xl border border-destructive/30 bg-destructive/5 p-5 sm:flex-row sm:items-center sm:justify-between'
        >
          <div className='flex items-start gap-3'>
            <span className='flex size-9 shrink-0 items-center justify-center rounded-full bg-destructive/10 text-destructive'>
              <AlertCircle
                className='size-4'
                strokeWidth={1.75}
                aria-hidden='true'
              />
            </span>
            <div>
              <h2 className='font-heading text-base font-semibold text-foreground'>
                Could not load dashboard statistics
              </h2>
              <p className='mt-1 text-body-sm text-muted-foreground'>{error}</p>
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

      {/* Volunteer Statistics Row (Admin card layout with role-scoped values) */}
      <div
        className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3'
        aria-busy={isLoading}
      >
        <StatCard
          title='Community Donors'
          value={
            error
              ? 'Unavailable'
              : dashboard
                ? dashboard.totalDonors.toLocaleString()
                : 'Unavailable'
          }
          isLoading={isLoading && !dashboard}
          description='Registered donors'
          icon={Users}
          tone='primary'
        />
        <StatCard
          title='Total Amount'
          value={totalFundingValue}
          isLoading={isLoading && !dashboard}
          description={totalFundingDescription}
          icon={DollarSign}
          tone='secondary'
        />
        <StatCard
          title='Total Donation Requests'
          value={totalDonationRequestsValue}
          isLoading={isLoading && !dashboard}
          description='All blood requests across the platform'
          icon={Droplets}
          tone='amber'
        />
      </div>

      <RequestWorkQueue
        title='Recent Donation Requests'
        description='The three most recently created requests across the platform.'
        pageSize={3}
        variant='all-requests'
        role='volunteer'
        showFilters={false}
        showPagination={false}
        onStatusChanged={reloadDashboard}
        headerAction={
          <Link
            href='/dashboard/all-blood-donation-request'
            className={cn(
              buttonVariants({ variant: 'ghost', size: 'sm' }),
              'shrink-0 gap-1.5 text-primary hover:text-primary'
            )}
          >
            <span>View All</span>
            <ArrowRight className='size-3.5' aria-hidden='true' />
          </Link>
        }
      />
      <Card className='border-border/80 bg-card shadow-none lg:col-span-12'>
        <CardHeader className='border-b border-border/60 pb-4'>
          <CardTitle className='font-heading text-lg font-semibold'>
            Quick Actions
          </CardTitle>
          <CardDescription>
            Open all donation requests or your profile.
          </CardDescription>
        </CardHeader>
        <CardContent className='grid gap-3 pt-5 md:grid-cols-3'>
          <Link
            href='/dashboard/all-blood-donation-request'
            className='flex items-center justify-between rounded-xl border border-border/80 bg-background/60 p-4 transition-colors hover:border-border hover:bg-muted/40'
          >
            <div className='flex items-center gap-3'>
              <span className='flex size-10 items-center justify-center rounded-lg bg-secondary/12 text-secondary dark:text-chart-2'>
                <Droplets className='size-5' aria-hidden='true' />
              </span>
              <div>
                <p className='font-heading text-sm font-semibold text-foreground'>
                  View All Donation Requests
                </p>
                <p className='text-xs text-muted-foreground'>
                  View, filter, and update request statuses
                </p>
              </div>
            </div>
            <ArrowRight
              className='size-4 text-muted-foreground'
              aria-hidden='true'
            />
          </Link>

          <Link
            href='/dashboard/profile'
            className='flex items-center justify-between rounded-xl border border-border/80 bg-background/60 p-4 transition-colors hover:border-border hover:bg-muted/40'
          >
            <div className='flex items-center gap-3'>
              <span className='flex size-10 items-center justify-center rounded-lg bg-muted text-muted-foreground'>
                <UserCircle className='size-5' aria-hidden='true' />
              </span>
              <div>
                <p className='font-heading text-sm font-semibold text-foreground'>
                  View Profile
                </p>
                <p className='text-xs text-muted-foreground'>
                  Review your account and location information
                </p>
              </div>
            </div>
            <ArrowRight
              className='size-4 text-muted-foreground'
              aria-hidden='true'
            />
          </Link>
        </CardContent>
      </Card>
    </div>
  )
}
