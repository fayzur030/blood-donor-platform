'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  AlertCircle,
  BarChart3,
  DollarSign,
  Droplets,
  RefreshCw,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

import { Button, buttonVariants } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { RequestWorkQueue } from '@/features/donations/components/request-work-queue'
import { cn } from '@/lib/utils'
import {
  VolunteerDashboardApiError,
  getVolunteerDashboard,
  type VolunteerDashboardData,
} from '../../services/volunteer-dashboard'
import { useDashboard } from '../dashboard-context'
import { EmptyState, StatCard } from '../dashboard-shared'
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

  const requestStatusData =
    dashboard?.requestStatusDistribution.map(({ status, count }) => ({
      name:
        status === 'inprogress'
          ? 'In progress'
          : status.charAt(0).toUpperCase() + status.slice(1),
      count,
      fill:
        status === 'pending'
          ? 'var(--chart-3)'
          : status === 'inprogress'
            ? 'var(--chart-2)'
            : status === 'done'
              ? 'var(--chart-1)'
              : 'var(--chart-4)',
    })) ?? []
  const monthlyCreationData =
    dashboard?.requestCreationByMonth.map(({ year, month, count }) => ({
      month: new Intl.DateTimeFormat('en', {
        month: 'short',
        year: 'numeric',
      }).format(new Date(year, month - 1, 1)),
      count,
    })) ?? []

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
        className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3'
        aria-busy={isLoading}
      >
        <StatCard
          title='Total Funding'
          value={totalFundingValue}
          description={totalFundingDescription}
          icon={DollarSign}
          tone='secondary'
        />
      </div>

      <div className='grid grid-cols-1 gap-6 lg:grid-cols-12'>
        <Card className='border-border/80 bg-card shadow-none lg:col-span-6'>
          <CardHeader className='border-b border-border/60 pb-4'>
            <CardTitle className='font-heading text-lg font-semibold'>
              Donation Request Status
            </CardTitle>
            <CardDescription>
              Current requests grouped by their status.
            </CardDescription>
          </CardHeader>
          <CardContent className='pt-5'>
            {isLoading ? (
              <div role='status' aria-label='Loading donation request chart' className='space-y-3 py-4'>
                <Skeleton className='mx-auto size-52 rounded-full' />
                <Skeleton className='mx-auto h-4 w-56' />
              </div>
            ) : error ? (
              <ChartError message={error} onRetry={reloadDashboard} />
            ) : requestStatusData.length === 0 ? (
              <EmptyState
                icon={BarChart3}
                title='No donation requests yet'
                description='The chart will show request status counts when donation requests are available.'
                className='min-h-[280px]'
              />
            ) : (
              <div
                role='img'
                aria-label={`Donation request statuses: ${requestStatusData
                  .map(({ name, count }) => `${name} ${count}`)
                  .join(', ')}`}
              >
                <ResponsiveContainer width='100%' height={300}>
                  <PieChart>
                    <Pie
                      data={requestStatusData}
                      dataKey='count'
                      nameKey='name'
                      innerRadius='52%'
                      outerRadius='76%'
                      paddingAngle={3}
                      stroke='none'
                    >
                      {requestStatusData.map((entry) => (
                        <Cell key={entry.name} fill={entry.fill} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value) => [value, 'Requests']}
                      contentStyle={{
                        borderRadius: '0.75rem',
                        border: '1px solid var(--border)',
                        backgroundColor: 'var(--popover)',
                        color: 'var(--popover-foreground)',
                      }}
                    />
                    <Legend
                      verticalAlign='bottom'
                      height={36}
                      wrapperStyle={{ fontSize: '12px' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className='border-border/80 bg-card shadow-none lg:col-span-6'>
          <CardHeader className='border-b border-border/60 pb-4'>
            <CardTitle className='font-heading text-lg font-semibold'>
              Requests Created Over Time
            </CardTitle>
            <CardDescription>
              Monthly request totals, grouped by their recorded creation date.
            </CardDescription>
          </CardHeader>
          <CardContent className='pt-5'>
            {isLoading ? (
              <div role='status' aria-label='Loading request history chart' className='space-y-3 py-4'>
                <Skeleton className='h-[260px] w-full' />
                <Skeleton className='h-4 w-40' />
              </div>
            ) : error ? (
              <ChartError message={error} onRetry={reloadDashboard} />
            ) : monthlyCreationData.length === 0 ? (
              <EmptyState
                icon={BarChart3}
                title='No request history yet'
                description='Monthly totals will appear here after donation requests have been created.'
                className='min-h-[280px]'
              />
            ) : (
              <div
                role='img'
                aria-label={`Monthly donation requests: ${monthlyCreationData
                  .map(({ month, count }) => `${month} ${count}`)
                  .join(', ')}`}
              >
                <ResponsiveContainer width='100%' height={300}>
                  <BarChart
                    data={monthlyCreationData}
                    margin={{ top: 8, right: 8, left: -20, bottom: 22 }}
                  >
                    <CartesianGrid
                      stroke='var(--border)'
                      strokeDasharray='3 3'
                      vertical={false}
                    />
                    <XAxis
                      dataKey='month'
                      angle={-25}
                      textAnchor='end'
                      height={52}
                      interval='preserveStartEnd'
                      tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      allowDecimals={false}
                      width={36}
                      tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      formatter={(value) => [value, 'Requests']}
                      contentStyle={{
                        borderRadius: '0.75rem',
                        border: '1px solid var(--border)',
                        backgroundColor: 'var(--popover)',
                        color: 'var(--popover-foreground)',
                      }}
                    />
                    <Bar
                      dataKey='count'
                      name='Requests'
                      fill='var(--chart-1)'
                      radius={[4, 4, 0, 0]}
                      maxBarSize={40}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className='grid grid-cols-1 gap-6 lg:grid-cols-12'>
        <div className='lg:col-span-12'>
          <RequestWorkQueue
            variant='all-requests'
            role='volunteer'
            title='Request Work Queue'
            description='Filter all donation requests and manage their statuses.'
            onStatusChanged={reloadDashboard}
          />
        </div>
      </div>
    </div>
  )
}

function ChartError({
  message,
  onRetry,
}: {
  message: string
  onRetry: () => void
}) {
  return (
    <div
      role='alert'
      className='flex min-h-[280px] flex-col items-center justify-center gap-3 text-center'
    >
      <BarChart3 className='size-8 text-muted-foreground' aria-hidden='true' />
      <p className='max-w-sm text-sm text-muted-foreground'>{message}</p>
      <Button type='button' variant='outline' size='sm' onClick={onRetry}>
        Try again
      </Button>
    </div>
  )
}
