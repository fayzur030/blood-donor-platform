'use client'

import { useEffect, useState } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { AlertCircle, RefreshCw, Siren } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { HomepageMotion } from '@/components/home/homepage-motion'
import { EmptyState } from '@/features/dashboards/components/dashboard-shared'
import {
  DonationRequestApiError,
  getEmergencyDonationRequests,
} from '@/features/donations/services/donations'
import { formatNumber } from '@/i18n/format'
import { cn } from '@/lib/utils'
import type { Pagination } from '@/types/api'
import type {
  EmergencyDonationRequestRecord,
  EmergencyRequestFilters,
} from '@/types/donation'
import type { AppLocale } from '@/i18n/routing'

import { EmergencyRequestCard } from './emergency-request-card'
import { EmergencyRequestsFilters } from './emergency-requests-filters'

const PAGE_LIMIT = 9
const EMPTY_FILTERS: EmergencyRequestFilters = {}

function isActiveRequest(request: EmergencyDonationRequestRecord): boolean {
  if (!request.expiresAt) return true
  return new Date(request.expiresAt).getTime() > Date.now()
}

export function EmergencyRequestsPage() {
  const locale = useLocale() as AppLocale
  const t = useTranslations('EmergencyRequests')
  const [filters, setFilters] = useState<EmergencyRequestFilters>(EMPTY_FILTERS)
  const [page, setPage] = useState(1)
  const [reloadKey, setReloadKey] = useState(0)
  const [requests, setRequests] = useState<EmergencyDonationRequestRecord[]>([])
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: PAGE_LIMIT,
    total: 0,
    totalPages: 1,
  })
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    let isActive = true

    getEmergencyDonationRequests(
      filters,
      { page, limit: PAGE_LIMIT },
      controller.signal
    )
      .then((result) => {
        if (!isActive) return
        setRequests(result.requests.filter(isActiveRequest))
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
        setError(
          requestError instanceof DonationRequestApiError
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
  }, [filters, page, reloadKey, t])

  function handleFiltersChange(nextFilters: EmergencyRequestFilters) {
    setIsLoading(true)
    setError(null)
    setFilters(nextFilters)
    setPage(1)
  }

  function resetFilters() {
    setIsLoading(true)
    setError(null)
    setFilters(EMPTY_FILTERS)
    setPage(1)
  }

  function goToPage(nextPage: number) {
    setIsLoading(true)
    setError(null)
    setPage(nextPage)
  }

  function retry() {
    setIsLoading(true)
    setError(null)
    setReloadKey((key) => key + 1)
  }

  const startItem =
    pagination.total === 0 ? 0 : (pagination.page - 1) * pagination.limit + 1
  const endItem = Math.min(pagination.page * pagination.limit, pagination.total)
  const isFiltering = isLoading && requests.length > 0

  return (
    <HomepageMotion>
      <div className='mx-auto w-full max-w-350 px-4 py-10 sm:px-6 sm:py-12 lg:px-8'>
        <div className='home-reveal max-w-2xl'>
          <p className='mb-3 inline-flex items-center gap-2 rounded-full border border-destructive/20 bg-destructive/5 px-3 py-1 text-xs font-semibold text-destructive'>
            <Siren className='size-3.5' aria-hidden='true' />
            {t('eyebrow')}
          </p>
          <h1 className='font-heading text-3xl font-semibold tracking-tight text-foreground sm:text-4xl'>
            {t('title')}
          </h1>
          <p className='mt-3 text-body-sm text-muted-foreground'>
            {t('description')}
          </p>
        </div>

        <div className='home-reveal mt-8'>
          <EmergencyRequestsFilters
            filters={filters}
            onChange={handleFiltersChange}
            onReset={resetFilters}
            isLoading={isLoading}
          />
        </div>

        <div className='mt-6' aria-busy={isLoading}>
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
                    <Skeleton className='h-5 w-24' />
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
              <span className='flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive' aria-hidden='true'>
                <AlertCircle className='size-5' strokeWidth={1.75} />
              </span>
              <h2 className='mt-4 font-heading text-base font-semibold text-foreground'>
                {t('errorTitle')}
              </h2>
              <p className='mt-1.5 max-w-[44ch] text-body-sm text-muted-foreground'>
                {error}
              </p>
              <Button
                type='button'
                variant='outline'
                size='sm'
                onClick={retry}
                className='mt-5 gap-2'
              >
                <RefreshCw className='size-3.5' aria-hidden='true' />
                {t('tryAgain')}
              </Button>
            </div>
          ) : requests.length === 0 ? (
            <div className='home-reveal'>
              <EmptyState
                icon={Siren}
                title={t('emptyTitle')}
                description={t('emptyDescription')}
              />
            </div>
          ) : (
            <>
              <ul
                className={cn(
                  'home-reveal-stagger grid list-none gap-5 p-0 md:grid-cols-2 xl:grid-cols-3',
                  isFiltering && 'opacity-60'
                )}
              >
                {requests.map((request) => (
                  <li key={request.id} className='h-full'>
                    <EmergencyRequestCard request={request} />
                  </li>
                ))}
              </ul>

              {pagination.total > 0 && (
                <nav
                  aria-label={t('paginationAria')}
                  className='mt-8 flex flex-col items-center justify-between gap-3 border-t border-border/60 pt-5 sm:flex-row'
                >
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
                      onClick={() => goToPage(page - 1)}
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
                      onClick={() => goToPage(page + 1)}
                    >
                      {t('next')}
                    </Button>
                  </div>
                </nav>
              )}
            </>
          )}
        </div>
      </div>
    </HomepageMotion>
  )
}
