'use client'

import { useEffect, useState } from 'react'
import { Link } from '@/i18n/navigation'
import { useLocale, useTranslations } from 'next-intl'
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
import { resolveAppLocale } from '@/i18n/locales'
import { formatBdt, formatNumber } from '@/i18n/format'
import type { AdminDashboardStats } from '@/types/admin'

export function AdminDashboardHome() {
  const t = useTranslations('Dashboard.admin')
  const tCommon = useTranslations('Dashboard.common')
  const tStatus = useTranslations('Status.donationRequest')
  const locale = resolveAppLocale(useLocale())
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
            : t('statsLoadError')
        )
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoadingStats(false)
      })

    return () => controller.abort()
  }, [reloadKey, t])

  const requestStatusData =
    stats?.requestStatusDistribution.map(({ status, count }) => ({
      name: tStatus(status),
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
      month: new Intl.DateTimeFormat(locale, {
        month: 'short',
        year: 'numeric',
      }).format(new Date(year, month - 1, 1)),
      count,
    })) ?? []

  const unavailableDescription =
    statsError ?? t('statsUnavailable')
  const totalUsersValue =
    statsError || !stats
      ? tCommon('unavailable')
      : formatNumber(stats.totalUsers, locale)
  const totalFundingValue =
    statsError || !stats || stats.totalFunding === null
      ? tCommon('unavailable')
      : formatBdt(stats.totalFunding, locale)
  const totalDonationRequestsValue =
    statsError || !stats
      ? tCommon('unavailable')
      : formatNumber(stats.totalDonationRequests, locale)

  return (
    <div className='space-y-6'>
      <DashboardWelcome
        userName={user?.name ?? t('adminFallbackName')}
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
              {t('manageUsers')}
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
                  {tCommon('giveFund')}
                </Button>
              }
            />
          </div>
        }
      />

      <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3'>
        <StatCard
          title={t('totalUsers')}
          value={totalUsersValue}
          isLoading={isLoadingStats}
          description={
            statsError
              ? unavailableDescription
              : t('totalUsersDescription')
          }
          icon={Users}
          tone='primary'
        />
        <StatCard
          title={t('totalFunding')}
          value={totalFundingValue}
          isLoading={isLoadingStats}
          description={
            statsError
              ? unavailableDescription
              : stats?.totalFunding === null
                ? t('totalFundingUnavailable')
                : t('totalFundingDescription')
          }
          icon={DollarSign}
          tone='secondary'
        />
        <StatCard
          title={t('totalDonationRequests')}
          value={totalDonationRequestsValue}
          isLoading={isLoadingStats}
          description={
            statsError
              ? unavailableDescription
              : t('totalDonationRequestsDescription')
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
              {t('statusChartTitle')}
            </CardTitle>
            <CardDescription>
              {t('statusChartDescription')}
            </CardDescription>
          </CardHeader>

          <CardContent className='pt-5'>
            {isLoadingStats ? (
              <div
                role='status'
                aria-label={t('statusChartLoading')}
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
                  {tCommon('tryAgain')}
                </Button>
              </div>
            ) : requestStatusData.length === 0 ? (
              <EmptyState
                icon={BarChart3}
                title={t('statusChartEmptyTitle')}
                description={t('statusChartEmptyDescription')}
                className='min-h-[280px]'
              />
            ) : (
              <div
                role='img'
                aria-label={t('statusChartAria', {
                  summary: requestStatusData
                    .map(({ name, count }) => `${name} ${formatNumber(count, locale)}`)
                    .join(', '),
                })}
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
                      formatter={(value) => [
                        typeof value === 'number' ? formatNumber(value, locale) : value,
                        t('requestsSeries'),
                      ]}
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
              {t('monthlyChartTitle')}
            </CardTitle>
            <CardDescription>
              {t('monthlyChartDescription')}
            </CardDescription>
          </CardHeader>

          <CardContent className='pt-5'>
            {isLoadingStats ? (
              <div
                role='status'
                aria-label={t('monthlyChartLoading')}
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
                  {tCommon('tryAgain')}
                </Button>
              </div>
            ) : monthlyCreationData.length === 0 ? (
              <EmptyState
                icon={BarChart3}
                title={t('monthlyChartEmptyTitle')}
                description={t('monthlyChartEmptyDescription')}
                className='min-h-[280px]'
              />
            ) : (
              <div
                role='img'
                aria-label={t('monthlyChartAria', {
                  summary: monthlyCreationData
                    .map(({ month, count }) => `${month} ${formatNumber(count, locale)}`)
                    .join(', '),
                })}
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
                      tickFormatter={(val: number) => formatNumber(val, locale)}
                      tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      formatter={(value) => [
                        typeof value === 'number' ? formatNumber(value, locale) : value,
                        t('requestsSeries'),
                      ]}
                      contentStyle={{
                        borderRadius: '0.75rem',
                        border: '1px solid var(--border)',
                        backgroundColor: 'var(--popover)',
                        color: 'var(--popover-foreground)',
                      }}
                    />
                    <Bar
                      dataKey='count'
                      name={t('requestsSeries')}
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
              {t('shortcutsTitle')}
            </CardTitle>
            <CardDescription>
              {t('shortcutsDescription')}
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
                    {t('shortcutUsersTitle')}
                  </p>
                  <p className='text-xs text-muted-foreground'>
                    {t('shortcutUsersDescription')}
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
                    {t('shortcutRequestsTitle')}
                  </p>
                  <p className='text-xs text-muted-foreground'>
                    {t('shortcutRequestsDescription')}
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
                    {t('shortcutProfileTitle')}
                  </p>
                  <p className='text-xs text-muted-foreground'>
                    {t('shortcutProfileDescription')}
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
