'use client'

import { useEffect, useState } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import {
  AlertCircle,
  Droplets,
  PlusCircle,
  RefreshCw,
  Search,
} from 'lucide-react'

import { Button, buttonVariants } from '@/components/ui/button'
import { HomepageMotion } from '@/components/home/homepage-motion'
import { Skeleton } from '@/components/ui/skeleton'
import { PublicDonationRequestCard } from '@/features/donations/components/public-donation-request-card'
import { cn } from '@/lib/utils'
import type { Pagination } from '@/types/api'
import { EmptyState } from '@/features/dashboards/components/dashboard-shared'
import {
  DonationRequestApiError,
  getPendingDonationRequests,
} from '@/features/donations/services/donations'
import type { PublicDonationRequestRecord } from '@/types/donation'
import { formatNumber } from '@/i18n/format'
import type { AppLocale } from '@/i18n/routing'

const PAGE_LIMIT = 9

export default function DonationRequestsPage() {
  const locale = useLocale() as AppLocale
  const t = useTranslations('DonationRequests')
  const [page, setPage] = useState(1)
  const [reloadKey, setReloadKey] = useState(0)
  const [requests, setRequests] = useState<PublicDonationRequestRecord[]>([])
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: PAGE_LIMIT,
    total: 0,
    totalPages: 1,
  })
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<{ message: string | null } | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    let isActive = true

    getPendingDonationRequests({ page, limit: PAGE_LIMIT }, controller.signal)
      .then((result) => {
        if (!isActive) return

        setRequests(result.requests)
        setPagination(result.pagination)
      })
      .catch((requestError: unknown) => {
        if (
          !isActive ||
          (requestError instanceof DOMException &&
            requestError.name === 'AbortError')
        ) {
          return
        }

        setError({
          message:
            requestError instanceof DonationRequestApiError
              ? requestError.message
              : null,
        })
      })
      .finally(() => {
        if (isActive) setIsLoading(false)
      })

    return () => {
      isActive = false
      controller.abort()
    }
  }, [page, reloadKey])

  function reloadCurrentPage() {
    setIsLoading(true)
    setError(null)
    setReloadKey((key) => key + 1)
  }

  function handlePageChange(nextPage: number) {
    setIsLoading(true)
    setError(null)
    setPage(nextPage)
  }

  const startItem =
    pagination.total === 0 ? 0 : (pagination.page - 1) * pagination.limit + 1
  const endItem = Math.min(pagination.page * pagination.limit, pagination.total)
  const isFiltering = isLoading && requests.length > 0

  return (
    <HomepageMotion>
    <div className='mx-auto w-full max-w-350 px-4 py-10 sm:px-6 sm:py-12 lg:px-8'>
      <div className='home-reveal max-w-2xl'>
        <h1 className='font-heading text-3xl font-semibold tracking-tight text-foreground sm:text-4xl'>
          {t('title')}
        </h1>
        <p className='mt-3 text-body-sm text-muted-foreground'>
          {t('description')}
        </p>
      </div>

      <div className='mt-8' aria-busy={isLoading}>
        {isLoading && requests.length === 0 ? (
          <div
            className='home-reveal-stagger grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3'
            role='status'
            aria-live='polite'
            aria-label={t('loadingAria')}
          >
            {[0, 1, 2, 3, 4, 5].map((item) => (
              <div
                key={item}
                className='home-reveal rounded-xl border border-border/80 bg-card p-5'
              >
                <div className='space-y-3'>
                  <Skeleton className='h-5 w-20' />
                  <Skeleton className='h-6 w-3/4' />
                  <Skeleton className='h-4 w-full' />
                  <Skeleton className='h-4 w-2/3' />
                  <Skeleton className='mt-5 h-9 w-full' />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div
            role='alert'
            className='home-reveal flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/25 px-6 py-10 text-center'
          >
            <span
              className='flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive'
              aria-hidden='true'
            >
              <AlertCircle className='size-5' strokeWidth={1.75} />
            </span>
            <h2 className='mt-4 font-heading text-base font-semibold text-foreground'>
              {t('errorTitle')}
            </h2>
            <p className='mt-1.5 max-w-[44ch] text-body-sm text-muted-foreground'>
              {error.message ?? t('errorFallback')}
            </p>
            <Button
              type='button'
              variant='outline'
              size='sm'
              onClick={reloadCurrentPage}
              className='mt-5 gap-2'
            >
              <RefreshCw className='size-3.5' aria-hidden='true' />
              {t('tryAgain')}
            </Button>
          </div>
        ) : requests.length === 0 ? (
          <div className='home-reveal'>
            <EmptyState
              icon={Droplets}
              title={t('emptyTitle')}
              description={t('emptyDescription')}
              action={
                <div className='flex flex-wrap justify-center gap-2'>
                  <Link
                    href='/dashboard/create-donation-request'
                    className={cn(
                      buttonVariants({ variant: 'default', size: 'sm' }),
                      'home-hover-button gap-1.5'
                    )}
                  >
                    <PlusCircle className='size-3.5' aria-hidden='true' />
                    {t('createRequest')}
                  </Link>
                  <Link
                    href='/search'
                    className={cn(
                      buttonVariants({ variant: 'outline', size: 'sm' }),
                      'home-hover-button gap-1.5'
                    )}
                  >
                    <Search className='size-3.5' aria-hidden='true' />
                    {t('searchDonors')}
                  </Link>
                </div>
              }
            />
          </div>
        ) : (
          <>
              <div
                key={`${page}-${reloadKey}`}
              className={cn(
                'home-reveal-stagger grid grid-cols-1 gap-4 transition-opacity md:grid-cols-2 xl:grid-cols-3',
                isFiltering && 'opacity-60'
              )}
            >
              {requests.map((request) => (
                <PublicDonationRequestCard key={request.id} request={request} />
              ))}
            </div>

            {pagination.total > 0 && (
              <div className='home-reveal mt-8 flex flex-col items-center justify-between gap-3 border-t border-border/60 pt-5 sm:flex-row'>
                <p className='text-xs text-muted-foreground tabular-nums'>
                  {t(
                    pagination.total === 1 ? 'showingOne' : 'showingOther',
                    {
                      start: formatNumber(startItem, locale),
                      end: formatNumber(endItem, locale),
                      total: formatNumber(pagination.total, locale),
                    }
                  )}
                </p>

                <div className='flex items-center gap-2'>
                    <Button
                    type='button'
                    variant='outline'
                    size='sm'
                    disabled={page <= 1 || isLoading}
                    onClick={() => handlePageChange(page - 1)}
                      className='home-hover-button'
                    >
                    {t('previous')}
                  </Button>
                  <span className='min-w-20 text-center text-xs font-medium text-muted-foreground tabular-nums'>
                    {t('pageOf', {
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
                      className='home-hover-button'
                    >
                    {t('next')}
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
    </HomepageMotion>
  )
}
