'use client'

import { Suspense, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { useLocale, useTranslations } from 'next-intl'
import {
  AlertCircle,
  Calendar,
  Info,
  LoaderCircle,
  RefreshCw,
  Wallet,
  XCircle,
} from 'lucide-react'
import { toast } from 'sonner'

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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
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
import { FundingCheckoutDialog } from '@/features/funding/components/funding-checkout-dialog'
import {
  FundingApiError,
  cancelFunding,
  getMyFunding,
} from '@/features/funding/services/funding'
import {
  formatBdtAmount,
  formatFundingDate,
  FundingStatusBadge,
} from '@/features/funding/components/funding-presentation'
import { formatNumber } from '@/i18n/format'
import { resolveAppLocale } from '@/i18n/locales'
import type { FundingRecord } from '@/types/funding'
import { cn } from '@/lib/utils'
import type { Pagination } from '@/types/api'

const PAGE_LIMIT = 10

function FundingHistoryTableHeader() {
  const t = useTranslations('Funding')

  return (
    <TableHeader>
      <TableRow className='hover:bg-transparent'>
        <TableHead className='pl-0'>{t('colDate')}</TableHead>
        <TableHead>{t('colAmount')}</TableHead>
        <TableHead>{t('colCurrency')}</TableHead>
        <TableHead>{t('colStatus')}</TableHead>
        <TableHead className='pr-0 text-right'>{t('colActions')}</TableHead>
      </TableRow>
    </TableHeader>
  )
}

function FundingContent() {
  const t = useTranslations('Funding')
  const tCommon = useTranslations('Dashboard.common')
  const locale = resolveAppLocale(useLocale())
  const searchParams = useSearchParams()
  const checkoutStatus = searchParams.get('checkout')

  const [fundings, setFundings] = useState<FundingRecord[]>([])
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: PAGE_LIMIT,
    total: 0,
    totalPages: 1,
  })
  const [page, setPage] = useState(1)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [cancelingFunding, setCancelingFunding] =
    useState<FundingRecord | null>(null)
  const [isCanceling, setIsCanceling] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    let isActive = true

    getMyFunding({ page, limit: PAGE_LIMIT }, controller.signal)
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
  }, [page, reloadKey, checkoutStatus, t])

  function reloadFundingHistory() {
    setIsLoading(true)
    setError(null)
    setReloadKey((key) => key + 1)
  }

  function handlePageChange(nextPage: number) {
    if (nextPage === page) return

    setIsLoading(true)
    setError(null)
    setPage(nextPage)
  }

  async function handleCancelConfirm() {
    if (!cancelingFunding || isCanceling) return

    setIsCanceling(true)

    try {
      const result = await cancelFunding(cancelingFunding.id)
      setCancelingFunding(null)

      switch (result.outcome) {
        case 'canceled':
          toast.success(t('cancelSuccess'))
          break
        case 'already_completed':
          toast.info(t('cancelAlreadyCompleted'))
          break
        case 'already_expired':
          toast.info(t('cancelAlreadyExpired'))
          break
        default:
          toast.info(t('cancelUnconfirmed'))
      }

      reloadFundingHistory()
    } catch (requestError) {
      toast.error(
        requestError instanceof FundingApiError
          ? requestError.message
          : t('cancelError')
      )
    } finally {
      setIsCanceling(false)
    }
  }

  const returnNotice =
    checkoutStatus === 'success'
      ? {
          icon: Info,
          title: t('returnSuccessTitle'),
          description: t('returnSuccessDescription'),
          className: 'border-status-inprogress-border bg-status-inprogress-bg',
          iconClassName: 'text-status-inprogress-fg',
        }
      : checkoutStatus === 'canceled'
        ? {
            icon: XCircle,
            title: t('returnCanceledTitle'),
            description: t('returnCanceledDescription'),
            className: 'border-status-canceled-border bg-status-canceled-bg',
            iconClassName: 'text-status-canceled-fg',
          }
        : null

  const NoticeIcon = returnNotice?.icon
  const startItem =
    pagination.total === 0 ? 0 : (pagination.page - 1) * pagination.limit + 1
  const endItem = Math.min(
    pagination.page * pagination.limit,
    pagination.total
  )
  const isRefreshing = isLoading && fundings.length > 0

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

      {returnNotice && NoticeIcon && (
        <div
          role='status'
          className={cn(
            'flex items-start gap-3 rounded-xl border p-4',
            returnNotice.className
          )}
        >
          <span
            className={cn(
              'flex size-9 shrink-0 items-center justify-center rounded-full bg-background/60',
              returnNotice.iconClassName
            )}
            aria-hidden='true'
          >
            <NoticeIcon className='size-4' strokeWidth={1.75} />
          </span>
          <div>
            <h2 className='font-heading text-sm font-semibold text-foreground'>
              {returnNotice.title}
            </h2>
            <p className='mt-1 text-body-sm text-muted-foreground'>
              {returnNotice.description}
            </p>
          </div>
        </div>
      )}

      <Card className='border-border/80 bg-card shadow-none'>
        <CardHeader className='border-b border-border/60 pb-4'>
          <CardTitle className='font-heading text-lg font-semibold'>{t('giveFundTitle')}</CardTitle>
          <CardDescription>
            {t('giveFundDescription')}
          </CardDescription>
        </CardHeader>
        <CardContent className='pt-6'>
          <FundingCheckoutDialog
            trigger={
              <Button size='lg' className='h-10 gap-2 px-4'>
                {t('giveFundTitle')}
              </Button>
            }
          />
        </CardContent>
      </Card>

      <Card className='border-border/80 bg-card shadow-none'>
        <CardHeader className='border-b border-border/60 pb-4'>
          <CardTitle className='font-heading text-lg font-semibold'>
            {t('myHistoryTitle')}
          </CardTitle>
          <CardDescription>
            {t('myHistoryDescription')}
          </CardDescription>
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
                          <Skeleton className='h-4 w-28' />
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
                          <div className='flex justify-end'>
                            <Skeleton className='h-7 w-16 rounded-md' />
                          </div>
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
                className='mt-5 gap-2'
              >
                <RefreshCw className='size-3.5' aria-hidden='true' />
                {tCommon('tryAgain')}
              </Button>
            </div>
          ) : fundings.length === 0 ? (
            <EmptyState
              icon={Wallet}
              title={t('emptyTitle')}
              description={t('emptyDescription')}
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
                        <p className='font-heading text-base font-semibold text-foreground tabular-nums'>
                          {formatBdtAmount(funding.amount, locale)}
                        </p>
                        <p className='mt-1 text-xs text-muted-foreground'>
                          {funding.currency}
                        </p>
                      </div>
                      <FundingStatusBadge status={funding.status} />
                    </div>
                    <p className='mt-3 inline-flex items-center gap-1.5 text-xs text-muted-foreground tabular-nums'>
                      <Calendar className='size-3.5 shrink-0' aria-hidden='true' />
                      {formatFundingDate(funding.createdAt, locale)}
                    </p>
                    {funding.status === 'pending' && (
                      <Button
                        type='button'
                        variant='outline'
                        className='mt-3 min-h-10 w-full gap-1.5 text-destructive hover:text-destructive'
                        disabled={isLoading || isCanceling}
                        onClick={() => setCancelingFunding(funding)}
                      >
                        <XCircle className='size-3.5' aria-hidden='true' />
                        {t('cancel')}
                      </Button>
                    )}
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
                          <span className='inline-flex items-center gap-1.5 text-xs text-muted-foreground tabular-nums'>
                            <Calendar
                              className='size-3.5 shrink-0'
                              aria-hidden='true'
                            />
                            {formatFundingDate(funding.createdAt, locale)}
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
                        <TableCell className='pr-0 text-right'>
                          {funding.status === 'pending' && (
                            <Button
                              type='button'
                              variant='outline'
                              size='sm'
                              className='gap-1.5 text-destructive hover:text-destructive'
                              disabled={isLoading || isCanceling}
                              onClick={() => setCancelingFunding(funding)}
                            >
                              <XCircle
                                className='size-3.5'
                                aria-hidden='true'
                              />
                              {t('cancel')}
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {pagination.total > 0 && (
                <div className='mt-5 flex flex-col items-center justify-between gap-3 border-t border-border/60 pt-4 sm:flex-row'>
                  <p className='text-xs text-muted-foreground tabular-nums'>
                    {t(pagination.total === 1 ? 'showingOne' : 'showingOther', {
                      start: formatNumber(startItem, locale),
                      end: formatNumber(endItem, locale),
                      total: formatNumber(pagination.total, locale),
                    })}
                  </p>

                  <div className='flex items-center gap-2'>
                    <Button
                      type='button'
                      variant='outline'
                      size='sm'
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
                      disabled={page >= pagination.totalPages || isLoading}
                      onClick={() => handlePageChange(page + 1)}
                    >
                      {tCommon('next')}
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      <Dialog
        open={Boolean(cancelingFunding)}
        onOpenChange={(open) => {
          if (!open && !isCanceling) setCancelingFunding(null)
        }}
      >
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle className='font-heading text-base font-semibold'>
              {t('cancelDialogTitle')}
            </DialogTitle>
            <DialogDescription>
              {t('cancelDialogDescription', {
                amountPart: cancelingFunding
                  ? t('cancelDialogAmountPart', {
                      amount: formatBdtAmount(cancelingFunding.amount, locale),
                    })
                  : '',
              })}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type='button'
              variant='outline'
              disabled={isCanceling}
              onClick={() => setCancelingFunding(null)}
            >
              {t('keepCheckout')}
            </Button>
            <Button
              type='button'
              variant='destructive'
              disabled={isCanceling}
              aria-busy={isCanceling}
              onClick={handleCancelConfirm}
            >
              {isCanceling ? (
                <>
                  <LoaderCircle
                    className='size-3.5 animate-spin'
                    aria-hidden='true'
                  />
                  {t('canceling')}
                </>
              ) : (
                t('cancelPendingCheckout')
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function FundingPageFallback() {
  const t = useTranslations('Funding')

  return (
    <div
      role='status'
      aria-label={t('loadingPageAria')}
      className='space-y-6'
    >
      <div>
        <Skeleton className='h-8 w-40' />
        <Skeleton className='mt-2 h-4 w-80 max-w-full' />
      </div>
      <Skeleton className='h-64 w-full rounded-xl' />
      <Skeleton className='h-72 w-full rounded-xl' />
    </div>
  )
}

export default function FundingPage() {
  return (
    <RoleGuard allowedRoles={['admin', 'donor', 'volunteer']}>
      <Suspense fallback={<FundingPageFallback />}>
        <FundingContent />
      </Suspense>
    </RoleGuard>
  )
}
