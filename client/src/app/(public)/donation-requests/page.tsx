'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  AlertCircle,
  Calendar,
  Clock,
  Droplets,
  Eye,
  MapPin,
  PlusCircle,
  RefreshCw,
  Search,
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
import { cn } from '@/lib/utils'
import {
  EmptyState,
  RequestStatusBadge,
} from '@/features/dashboards/components/dashboard-shared'
import {
  DonationRequestApiError,
  getPendingDonationRequests,
} from '@/features/donations/services/donations'
import {
  API_TO_DISPLAY_STATUS,
  type DonationRequestPagination,
  type PublicDonationRequestRecord,
} from '@/features/donations/types'

const PAGE_LIMIT = 9

export default function DonationRequestsPage() {
  const [page, setPage] = useState(1)
  const [reloadKey, setReloadKey] = useState(0)
  const [requests, setRequests] = useState<PublicDonationRequestRecord[]>([])
  const [pagination, setPagination] = useState<DonationRequestPagination>({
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

        setError(
          requestError instanceof DonationRequestApiError
            ? requestError.message
            : 'Pending donation requests could not be loaded. Please try again.'
        )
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
    <div className='mx-auto w-full max-w-350 px-4 py-10 sm:px-6 sm:py-12 lg:px-8'>
      <div className='max-w-2xl'>
        <h1 className='font-heading text-3xl font-semibold tracking-tight text-foreground sm:text-4xl'>
          Blood Donation Requests
        </h1>
        <p className='mt-3 text-body-sm text-muted-foreground'>
          Only Pending blood donation requests are shown here. Open a request
          to view its details and confirm your interest in donating.
        </p>
      </div>

      <div className='mt-8' aria-busy={isLoading}>
        {isLoading && requests.length === 0 ? (
          <div
            className='grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3'
            role='status'
            aria-live='polite'
            aria-label='Loading pending donation requests'
          >
            {[0, 1, 2, 3, 4, 5].map((item) => (
              <div
                key={item}
                className='rounded-xl border border-border/80 bg-card p-5'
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
            className='flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/25 px-6 py-10 text-center'
          >
            <span
              className='flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive'
              aria-hidden='true'
            >
              <AlertCircle className='size-5' strokeWidth={1.75} />
            </span>
            <h2 className='mt-4 font-heading text-base font-semibold text-foreground'>
              Could not load donation requests
            </h2>
            <p className='mt-1.5 max-w-[44ch] text-body-sm text-muted-foreground'>
              {error}
            </p>
            <Button
              type='button'
              variant='outline'
              size='sm'
              onClick={reloadCurrentPage}
              className='mt-5 gap-2'
            >
              <RefreshCw className='size-3.5' aria-hidden='true' />
              Try Again
            </Button>
          </div>
        ) : requests.length === 0 ? (
          <EmptyState
            icon={Droplets}
            title='No pending donation requests'
            description='There are currently no pending blood donation requests. You can create a request or search for donors instead.'
            action={
              <div className='flex flex-wrap justify-center gap-2'>
                <Link
                  href='/dashboard/create-donation-request'
                  className={cn(
                    buttonVariants({ variant: 'default', size: 'sm' }),
                    'gap-1.5'
                  )}
                >
                  <PlusCircle className='size-3.5' aria-hidden='true' />
                  Create a Request
                </Link>
                <Link
                  href='/search'
                  className={cn(
                    buttonVariants({ variant: 'outline', size: 'sm' }),
                    'gap-1.5'
                  )}
                >
                  <Search className='size-3.5' aria-hidden='true' />
                  Search Donors
                </Link>
              </div>
            }
          />
        ) : (
          <>
            <div
              className={cn(
                'grid grid-cols-1 gap-5 transition-opacity md:grid-cols-2 xl:grid-cols-3',
                isFiltering && 'opacity-60'
              )}
            >
              {requests.map((request) => (
                <Card
                  key={request.id}
                  className='h-full gap-0 overflow-hidden border-border/80 bg-card shadow-none'
                >
                  <div
                    className='h-1 w-full bg-status-pending-border'
                    aria-hidden='true'
                  />
                  <CardHeader className='pb-4'>
                    <div className='flex items-start justify-between gap-3'>
                      <span className='inline-flex items-center rounded-md bg-primary/10 px-2 py-0.5 font-heading text-xs font-bold text-primary'>
                        {request.bloodGroup}
                      </span>
                      <RequestStatusBadge
                        status={API_TO_DISPLAY_STATUS[request.status]}
                      />
                    </div>
                    <div className='pt-2'>
                      <CardTitle className='font-heading text-lg font-semibold text-foreground'>
                        {request.recipientName}
                      </CardTitle>
                      <CardDescription className='mt-1.5 flex items-center gap-1.5 text-xs text-muted-foreground'>
                        <MapPin
                          className='size-3.5 shrink-0'
                          aria-hidden='true'
                        />
                        <span>
                          {request.upazila}, {request.district}
                        </span>
                      </CardDescription>
                    </div>
                  </CardHeader>

                  <CardContent className='flex flex-1 flex-col justify-between gap-5'>
                    <dl className='space-y-2 text-xs text-muted-foreground'>
                      <div className='flex items-center gap-2'>
                        <dt className='sr-only'>Donation date</dt>
                        <Calendar
                          className='size-3.5 shrink-0'
                          aria-hidden='true'
                        />
                        <dd className='tabular-nums'>
                          {request.donationDate}
                        </dd>
                      </div>
                      <div className='flex items-center gap-2'>
                        <dt className='sr-only'>Donation time</dt>
                        <Clock
                          className='size-3.5 shrink-0'
                          aria-hidden='true'
                        />
                        <dd className='tabular-nums'>
                          {request.donationTime}
                        </dd>
                      </div>
                    </dl>

                    <Link
                      href={`/donation-requests/${request.id}`}
                      className={cn(
                        buttonVariants({ variant: 'outline', size: 'sm' }),
                        'w-full justify-center gap-1.5'
                      )}
                    >
                      <Eye className='size-3.5' aria-hidden='true' />
                      View
                    </Link>
                  </CardContent>
                </Card>
              ))}
            </div>

            {pagination.total > 0 && (
              <div className='mt-8 flex flex-col items-center justify-between gap-3 border-t border-border/60 pt-5 sm:flex-row'>
                <p className='text-xs text-muted-foreground tabular-nums'>
                  Showing {startItem}-{endItem} of {pagination.total}{' '}
                  {pagination.total === 1 ? 'request' : 'requests'}
                </p>

                <div className='flex items-center gap-2'>
                  <Button
                    type='button'
                    variant='outline'
                    size='sm'
                    disabled={page <= 1 || isLoading}
                    onClick={() => handlePageChange(page - 1)}
                  >
                    Previous
                  </Button>
                  <span className='min-w-20 text-center text-xs font-medium text-muted-foreground tabular-nums'>
                    Page {pagination.page} of {pagination.totalPages}
                  </span>
                  <Button
                    type='button'
                    variant='outline'
                    size='sm'
                    disabled={page >= pagination.totalPages || isLoading}
                    onClick={() => handlePageChange(page + 1)}
                  >
                    Next
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
