'use client'

import { useEffect, useMemo, useState } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import {
  AlertCircle,
  Calendar,
  RefreshCw,
  Wallet,
} from 'lucide-react'

import RoleGuard from '@/components/auth/RoleGuard'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { EmptyState } from '@/features/dashboards/components/dashboard-shared'
import {
  FundingApiError,
  getAllFunding,
} from '@/features/funding/services/funding'
import {
  formatBdtAmount,
  formatFundingDate,
  FundingStatusBadge,
} from '@/features/funding/components/funding-presentation'
import type {
  FundingRecord,
  FundingStatus,
} from '@/types/funding'
import { formatNumber } from '@/i18n/format'
import { resolveAppLocale } from '@/i18n/locales'
import { cn } from '@/lib/utils'
import type { Pagination } from '@/types/api'

const STATUS_FILTERS: Array<'all' | FundingStatus> = [
  'all',
  'pending',
  'completed',
  'canceled',
  'failed',
]

const PAGE_SIZE_VALUES = [5, 10, 20, 50] as const

const DEFAULT_PAGE_SIZE = 10

function FundingHistoryTableHeader() {
  const t = useTranslations('FundingHistory')

  return (
    <TableHeader>
      <TableRow className='hover:bg-transparent'>
        <TableHead className='pl-0'>{t('colFunderName')}</TableHead>
        <TableHead>{t('colAmount')}</TableHead>
        <TableHead>{t('colCurrency')}</TableHead>
        <TableHead>{t('colStatus')}</TableHead>
        <TableHead className='pr-0'>{t('colDate')}</TableHead>
      </TableRow>
    </TableHeader>
  )
}

function FundingHistoryContent() {
  const t = useTranslations('FundingHistory')
  const tCommon = useTranslations('Dashboard.common')
  const tStatus = useTranslations('Status.funding')
  const locale = resolveAppLocale(useLocale())
  const pageSizeOptions = useMemo(
    () =>
      PAGE_SIZE_VALUES.map((value) => ({
        value,
        label: tCommon('perPage', { count: formatNumber(value, locale) }),
      })),
    [tCommon, locale]
  )
  const [statusFilter, setStatusFilter] = useState<'all' | FundingStatus>('all')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE)
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: DEFAULT_PAGE_SIZE,
    total: 0,
    totalPages: 1,
  })
  const [fundings, setFundings] = useState<FundingRecord[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    let isActive = true

    getAllFunding(
      {
        status: statusFilter === 'all' ? undefined : statusFilter,
        page,
        limit: pageSize,
      },
      controller.signal
    )
      .then((result) => {
        if (!isActive) return

        setFundings(result.fundings)
        setPagination(result.pagination)

        if (page > result.pagination.totalPages) {
          setPage(result.pagination.totalPages)
        }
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
          requestError instanceof FundingApiError
            ? requestError.message
            : t('errorFallback')
        )
      })
      .finally(() => {
        if (isActive) setIsLoading(false)
      })

    return () => {
      isActive = false
      controller.abort()
    }
  }, [statusFilter, page, pageSize, reloadKey, t])

  function reloadFundingHistory() {
    setIsLoading(true)
    setError(null)
    setReloadKey((key) => key + 1)
  }

  function handleFilterChange(status: 'all' | FundingStatus) {
    if (status === statusFilter) return

    setIsLoading(true)
    setError(null)
    setStatusFilter(status)
    setPage(1)
  }

  function handlePageChange(nextPage: number) {
    if (nextPage === page) return

    setIsLoading(true)
    setError(null)
    setPage(nextPage)
  }

  function handlePageSizeChange(nextPageSize: number) {
    if (nextPageSize === pageSize) return

    setIsLoading(true)
    setError(null)
    setPageSize(nextPageSize)
    setPage(1)
  }

  const isRefreshing = isLoading && fundings.length > 0
  const startItem =
    pagination.total === 0 ? 0 : (pagination.page - 1) * pagination.limit + 1
  const endItem = Math.min(
    pagination.page * pagination.limit,
    pagination.total
  )

  return (
    <div className='space-y-6'>
      <div>
        <h1 className='font-heading text-2xl font-semibold tracking-tight text-foreground'>
          {t('title')}
        </h1>
        <p className='mt-1 text-body-sm text-muted-foreground'>
          {t('description')}
        </p>
      </div>

      <Card className='border-border/80 bg-card shadow-none'>
        <CardHeader className='flex flex-col justify-between gap-4 border-b border-border/60 pb-4 lg:flex-row lg:items-center'>
          <div>
            <CardTitle className='font-heading text-lg font-semibold'>
              {t('cardTitle')}
            </CardTitle>
            <CardDescription>
              {t('cardDescription')}
            </CardDescription>
          </div>

          <div className='flex flex-wrap items-center gap-2'>
            <div className='flex flex-wrap items-center gap-1.5'>
              {STATUS_FILTERS.map((status) => (
                <button
                  key={status}
                  type='button'
                  onClick={() => handleFilterChange(status)}
                  aria-pressed={statusFilter === status}
                  className={cn(
                    'min-h-10 cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition-colors md:min-h-0',
                    statusFilter === status
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground'
                  )}
                >
                  {status === 'all' ? tCommon('all') : tStatus(status)}
                </button>
              ))}
            </div>

            <Button
              type='button'
              variant='outline'
              size='sm'
              onClick={reloadFundingHistory}
              disabled={isLoading}
              aria-busy={isLoading}
              className='min-h-10 gap-1.5 md:min-h-7'
            >
              <RefreshCw
                className={cn('size-3.5', isLoading && 'animate-spin')}
                aria-hidden='true'
              />
              {tCommon('refresh')}
            </Button>
          </div>
        </CardHeader>

        <CardContent className='pt-6' aria-busy={isLoading}>
          {isLoading && fundings.length === 0 ? (
            <div
              role='status'
              aria-live='polite'
              aria-label={t('loadingAria')}
            >
              <div className='space-y-3 md:hidden'>
                {[0, 1, 2].map((item) => (
                  <div
                    key={item}
                    className='space-y-3 rounded-xl border border-border/80 bg-background/60 p-4'
                  >
                    <Skeleton className='h-5 w-32' />
                    <Skeleton className='h-4 w-24' />
                    <Skeleton className='h-7 w-24 rounded-full' />
                  </div>
                ))}
              </div>
              <div className='hidden md:block'>
                <Table>
                  <FundingHistoryTableHeader />
                  <TableBody>
                    {[0, 1, 2, 3].map((item) => (
                      <TableRow key={item} className='hover:bg-transparent'>
                        <TableCell className='pl-0'>
                          <Skeleton className='h-4 w-32' />
                        </TableCell>
                        <TableCell>
                          <Skeleton className='h-4 w-24' />
                        </TableCell>
                        <TableCell>
                          <Skeleton className='h-4 w-16' />
                        </TableCell>
                        <TableCell>
                          <Skeleton className='h-5 w-24 rounded-full' />
                        </TableCell>
                        <TableCell className='pr-0'>
                          <Skeleton className='h-4 w-28' />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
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
                {t('errorTitle')}
              </h3>
              <p className='mt-1.5 max-w-[44ch] text-body-sm text-muted-foreground'>
                {error}
              </p>
              <Button
                type='button'
                variant='outline'
                size='sm'
                onClick={reloadFundingHistory}
                className='mt-5 min-h-10 gap-2 md:min-h-7'
              >
                <RefreshCw className='size-3.5' aria-hidden='true' />
                {tCommon('tryAgain')}
              </Button>
            </div>
          ) : fundings.length === 0 ? (
            <EmptyState
              icon={Wallet}
              title={
                statusFilter === 'all'
                  ? t('emptyAllTitle')
                  : t('emptyFilteredTitle')
              }
              description={
                statusFilter === 'all'
                  ? t('emptyAllDescription')
                  : t('emptyFilteredDescription', {
                      status: tStatus(statusFilter),
                    })
              }
            />
          ) : (
            <>
              <div
                className={cn(
                  'space-y-3 transition-opacity md:hidden',
                  isRefreshing && 'opacity-60'
                )}
              >
                {fundings.map((funding) => (
                  <div
                    key={funding.id}
                    className='rounded-xl border border-border/80 bg-background/60 p-4'
                  >
                    <div className='flex items-start justify-between gap-3'>
                      <div className='min-w-0'>
                        <p className='truncate font-heading text-base font-semibold text-foreground'>
                          {funding.funderName || '—'}
                        </p>
                        <p className='mt-1 font-heading text-sm font-semibold text-foreground tabular-nums'>
                          {formatBdtAmount(funding.amount, locale)}{' '}
                          <span className='text-xs font-medium text-muted-foreground'>
                            {funding.currency}
                          </span>
                        </p>
                      </div>
                      <FundingStatusBadge status={funding.status} />
                    </div>
                    <p className='mt-3 inline-flex items-center gap-1.5 text-xs text-muted-foreground tabular-nums'>
                      <Calendar className='size-3.5 shrink-0' aria-hidden='true' />
                      {formatFundingDate(funding.createdAt, locale)}
                    </p>
                  </div>
                ))}
              </div>
              <div
                className={cn(
                  'hidden overflow-x-auto transition-opacity md:block',
                  isRefreshing && 'opacity-60'
                )}
              >
                <Table>
                  <FundingHistoryTableHeader />
                  <TableBody>
                    {fundings.map((funding) => (
                      <TableRow key={funding.id}>
                        <TableCell className='pl-0'>
                          <span className='font-heading text-sm font-semibold text-foreground'>
                            {funding.funderName || '—'}
                          </span>
                        </TableCell>
                        <TableCell>
                          <span className='font-heading text-sm font-semibold text-foreground tabular-nums'>
                            {formatBdtAmount(funding.amount, locale)}
                          </span>
                        </TableCell>
                        <TableCell>
                          <span className='text-xs font-medium text-muted-foreground uppercase'>
                            {funding.currency}
                          </span>
                        </TableCell>
                        <TableCell>
                          <FundingStatusBadge status={funding.status} />
                        </TableCell>
                        <TableCell className='pr-0'>
                          <span className='inline-flex items-center gap-1.5 text-xs text-muted-foreground tabular-nums'>
                            <Calendar
                              className='size-3.5 shrink-0'
                              aria-hidden='true'
                            />
                            {formatFundingDate(funding.createdAt, locale)}
                          </span>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {pagination.total > 0 && (
                <div className='mt-5 flex flex-col gap-3 border-t border-border/60 pt-4 sm:flex-row sm:items-center sm:justify-between'>
                  <p className='text-xs text-muted-foreground tabular-nums'>
                    {t(pagination.total === 1 ? 'showingOne' : 'showingOther', {
                      start: formatNumber(startItem, locale),
                      end: formatNumber(endItem, locale),
                      total: formatNumber(pagination.total, locale),
                    })}
                  </p>

                  <div className='flex flex-wrap items-center gap-2'>
                    <Select
                      items={pageSizeOptions}
                      value={pageSize}
                      onValueChange={(value) => {
                        if (typeof value === 'number') {
                          handlePageSizeChange(value)
                        }
                      }}
                      disabled={isLoading}
                    >
                      <SelectTrigger size='sm' aria-label={t('perPageAria')}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {pageSizeOptions.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>

                    <div className='flex items-center gap-2'>
                      <Button
                        type='button'
                        variant='outline'
                        size='sm'
                        className='min-h-10 md:min-h-7'
                        disabled={page <= 1 || isLoading}
                        onClick={() => handlePageChange(page - 1)}
                      >
                        {tCommon('previous')}
                      </Button>
                      <span className='min-w-20 text-center text-xs font-medium text-muted-foreground tabular-nums'>
                        {tCommon('pageOf', {
                          page: formatNumber(pagination.page, locale),
                          totalPages: formatNumber(pagination.totalPages, locale),
                        })}
                      </span>
                      <Button
                        type='button'
                        variant='outline'
                        size='sm'
                        className='min-h-10 md:min-h-7'
                        disabled={page >= pagination.totalPages || isLoading}
                        onClick={() => handlePageChange(page + 1)}
                      >
                        {tCommon('next')}
                      </Button>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

export default function FundingHistoryPage() {
  return (
    <RoleGuard allowedRoles={['admin']}>
      <FundingHistoryContent />
    </RoleGuard>
  )
}
