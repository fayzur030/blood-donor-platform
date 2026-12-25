'use client'

import { useEffect, useState } from 'react'
import { Link } from '@/i18n/navigation'
import {
  ArrowRight,
  BarChart3,
  DollarSign,
  Droplets,
  UserCircle,
  Users,
  Wallet,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  Cell,
  CartesianGrid,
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
import { FundingCheckoutDialog } from '@/features/funding/components/funding-checkout-dialog'
import { cn } from '@/lib/utils'
import { useDashboard } from '../dashboard-context'
import { EmptyState, StatCard } from '../dashboard-shared'
import { DashboardWelcome } from '../dashboard-welcome'
import {
  AdminDashboardApiError,
  getAdminDashboardStats,
} from '../../services/admin-dashboard'
import type { AdminDashboardStats } from '@/types/admin'
import { formatBdtAmount } from '@/features/funding/components/funding-presentation'

export function AdminDashboardHome() {
  const { user, profile } = useDashboard()
  const [stats, setStats] = useState<AdminDashboardStats | null>(null)
  const [statsError, setStatsError] = useState<string | null>(null)
  const [isLoadingStats, setIsLoadingStats] = useState(true)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    getAdminDashboardStats(controller.signal)
      .then(setStats)
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === 'AbortError') return
        setStatsError(
          error instanceof AdminDashboardApiError
            ? error.message
            : 'Dashboard statistics could not be loaded.'
        )
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoadingStats(false)
      })

    return () => controller.abort()
  }, [reloadKey])

  const requestStatusData =
    stats?.requestStatusDistribution.map(({ status, count }) => ({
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
    stats?.requestCreationByMonth.map(({ year, month, count }) => ({
      month: new Intl.DateTimeFormat('en', {
        month: 'short',
        year: 'numeric',
      }).format(new Date(year, month - 1, 1)),
      count,
    })) ?? []

  const unavailableDescription =
    statsError ?? 'Dashboard statistics are unavailable.'
  const totalUsersValue =
    statsError || !stats ? 'Unavailable' : stats.totalUsers.toLocaleString()
  const totalFundingValue =
    statsError || !stats || stats.totalFunding === null
      ? 'Unavailable'
      : formatBdtAmount(stats.totalFunding)
  const totalDonationRequestsValue =
    statsError || !stats
      ? 'Unavailable'
      : stats.totalDonationRequests.toLocaleString()

  return (
    <div className='space-y-6'>
      <DashboardWelcome
        userName={user?.name ?? 'Administrator'}
        role='admin'
        profile={profile}
        action={
          <div className='flex flex-wrap gap-3'>
            <Link
              href='/dashboard/all-users'
              className={cn(
                buttonVariants({ variant: 'default', size: 'lg' }),
                'h-11 gap-2 rounded-lg px-5 font-medium'
              )}
            >
              <Users className='size-4' aria-hidden='true' />
              Manage Users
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

      <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3'>
        <StatCard
          title='Total Users'
          value={totalUsersValue}
          isLoading={isLoadingStats}
          description={
            statsError
              ? unavailableDescription
              : 'Registered donors, volunteers & admins'
          }
          icon={Users}
          tone='primary'
        />
        <StatCard
          title='Total Funding'
          value={totalFundingValue}
          isLoading={isLoadingStats}
          description={
            statsError
              ? unavailableDescription
              : stats?.totalFunding === null
                ? 'Funding totals are unavailable.'
                : 'Verified platform contributions'
          }
          icon={DollarSign}
          tone='secondary'
        />
        <StatCard
          title='Total Donation Requests'
          value={totalDonationRequestsValue}
          isLoading={isLoadingStats}
          description={
            statsError
              ? unavailableDescription
              : 'All blood requests across platform'
          }
          icon={Droplets}
          tone='amber'
        />
      </div>

      {/* Request charts and admin shortcuts */}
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
            {isLoadingStats ? (
              <div
                role='status'
                aria-label='Loading donation request chart'
                className='space-y-3 py-4'
              >
                <Skeleton className='mx-auto size-52 rounded-full' />
                <Skeleton className='mx-auto h-4 w-56' />
              </div>
            ) : statsError ? (
              <div
                role='alert'
                className='flex min-h-[280px] flex-col items-center justify-center gap-3 text-center'
              >
                <BarChart3
                  className='size-8 text-muted-foreground'
                  aria-hidden='true'
                />
                <p className='max-w-sm text-sm text-muted-foreground'>
                  {statsError}
                </p>
                <Button
                  type='button'
                  variant='outline'
                  size='sm'
                  onClick={() => {
                    setIsLoadingStats(true)
                    setStatsError(null)
                    setReloadKey((key) => key + 1)
                  }}
                >
                  Try again
                </Button>
              </div>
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
            {isLoadingStats ? (
              <div
                role='status'
                aria-label='Loading request history chart'
                className='space-y-3 py-4'
              >
                <Skeleton className='h-[260px] w-full' />
                <Skeleton className='h-4 w-40' />
              </div>
            ) : statsError ? (
              <div
                role='alert'
                className='flex min-h-[280px] flex-col items-center justify-center gap-3 text-center'
              >
                <BarChart3
                  className='size-8 text-muted-foreground'
                  aria-hidden='true'
                />
                <p className='max-w-sm text-sm text-muted-foreground'>
                  {statsError}
                </p>
                <Button
                  type='button'
                  variant='outline'
                  size='sm'
                  onClick={() => {
                    setIsLoadingStats(true)
                    setStatsError(null)
                    setReloadKey((key) => key + 1)
                  }}
                >
                  Try again
                </Button>
              </div>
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

        <Card className='border-border/80 bg-card shadow-none lg:col-span-12'>
          <CardHeader className='border-b border-border/60 pb-4'>
            <CardTitle className='font-heading text-lg font-semibold'>
              Administration Shortcuts
            </CardTitle>
            <CardDescription>
              Jump directly to user governance, request oversight, or profile
              settings.
            </CardDescription>
          </CardHeader>

          <CardContent className='grid gap-3 pt-5 md:grid-cols-3'>
            <Link
              href='/dashboard/all-users'
              className='flex items-center justify-between rounded-xl border border-border/80 bg-background/60 p-4 transition-colors hover:border-border hover:bg-muted/40'
            >
              <div className='flex items-center gap-3'>
                <span className='flex size-10 items-center justify-center rounded-lg bg-accent text-accent-foreground'>
                  <Users className='size-5' aria-hidden='true' />
                </span>
                <div>
                  <p className='font-heading text-sm font-semibold text-foreground'>
                    All Users
                  </p>
                  <p className='text-xs text-muted-foreground'>
                    View users, block/unblock accounts, and assign roles
                  </p>
                </div>
              </div>
              <ArrowRight
                className='size-4 text-muted-foreground'
                aria-hidden='true'
              />
            </Link>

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
                    All Blood Donation Requests
                  </p>
                  <p className='text-xs text-muted-foreground'>
                    Review, update, or manage all platform requests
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
                    Admin Profile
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
    </div>
  )
}
