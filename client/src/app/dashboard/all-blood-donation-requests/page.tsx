'use client'

import { useEffect, useState } from 'react'
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Droplets,
  LoaderCircle,
  MapPin,
  RefreshCw,
  XCircle,
} from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import RoleGuard from '@/components/auth/RoleGuard'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { cn } from '@/lib/utils'
import { useDashboard } from '@/features/dashboards/components/dashboard-context'
import {
  EmptyState,
  RequestStatusBadge,
} from '@/features/dashboards/components/dashboard-shared'
import type { DonationRequestStatus } from '@/features/dashboards/types'
import {
  DonationRequestApiError,
  getAllDonationRequests,
  updateDonationRequestStatus,
} from '@/features/donations/services/donations'
import {
  API_TO_DISPLAY_STATUS,
  DISPLAY_TO_API_STATUS,
  type DonationRequestPagination,
  type DonationRequestRecord,
} from '@/features/donations/types'

const STATUS_FILTERS: Array<'All' | DonationRequestStatus> = [
  'All',
  'Pending',
  'inprogress',
  'Done',
  'Canceled',
]

const PAGE_LIMIT = 10

interface StatusUpdateState {
  id: string
  status: 'done' | 'canceled'
}

function AllBloodDonationRequestsContent() {
  const { role } = useDashboard()
  const [selectedStatus, setSelectedStatus] = useState<
    'All' | DonationRequestStatus
  >('All')
  const [page, setPage] = useState(1)
  const [reloadKey, setReloadKey] = useState(0)
  const [requests, setRequests] = useState<DonationRequestRecord[]>([])
  const [pagination, setPagination] = useState<DonationRequestPagination>({
    page: 1,
    limit: PAGE_LIMIT,
    total: 0,
    totalPages: 1,
  })
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [updatingStatus, setUpdatingStatus] =
    useState<StatusUpdateState | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    let isActive = true

    getAllDonationRequests(
      {
        status:
          selectedStatus === 'All'
            ? undefined
            : DISPLAY_TO_API_STATUS[selectedStatus],
        page,
        limit: PAGE_LIMIT,
      },
      controller.signal
    )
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
            : 'Donation requests could not be loaded. Please try again.'
        )
      })
      .finally(() => {
        if (isActive) setIsLoading(false)
      })

    return () => {
      isActive = false
      controller.abort()
    }
  }, [selectedStatus, page, reloadKey])

  function reloadCurrentPage() {
    setIsLoading(true)
    setError(null)
    setReloadKey((key) => key + 1)
  }

  function handleFilterChange(status: 'All' | DonationRequestStatus) {
    if (status === selectedStatus) return
    setIsLoading(true)
    setError(null)
    setSelectedStatus(status)
    setPage(1)
  }

  function handlePageChange(nextPage: number) {
    setIsLoading(true)
    setError(null)
    setPage(nextPage)
  }

  async function handleStatusChange(
    request: DonationRequestRecord,
    status: 'done' | 'canceled'
  ) {
    setUpdatingStatus({ id: request.id, status })

    try {
      await updateDonationRequestStatus(request.id, status)
      toast.success(
        status === 'done'
          ? 'Donation request marked as done.'
          : 'Donation request canceled.'
      )

      if (
        selectedStatus === 'inprogress' &&
        requests.length === 1 &&
        page > 1
      ) {
        setIsLoading(true)
        setError(null)
        setPage((current) => current - 1)
      } else {
        reloadCurrentPage()
      }
    } catch (requestError) {
      toast.error(
        requestError instanceof DonationRequestApiError
          ? requestError.message
          : 'Unable to update donation request status. Please try again.'
      )
    } finally {
      setUpdatingStatus(null)
    }
  }

  const startItem =
    pagination.total === 0 ? 0 : (pagination.page - 1) * pagination.limit + 1
  const endItem = Math.min(pagination.page * pagination.limit, pagination.total)
  const isFiltering = isLoading && requests.length > 0

  return (
    <div className='space-y-6'>
      <div>
        <h1 className='font-heading text-2xl font-semibold tracking-tight text-foreground'>
          All Blood Donation Requests
        </h1>
        <p className='mt-1 text-body-sm text-muted-foreground'>
          {role === 'admin'
            ? 'View and manage all blood donation requests across the platform.'
            : 'View all blood donation requests and update their statuses.'}
        </p>
      </div>

      <Card className='border-border/80 bg-card shadow-none'>
        <CardHeader className='flex flex-col justify-between gap-4 border-b border-border/60 pb-4 sm:flex-row sm:items-center'>
          <div>
            <CardTitle className='font-heading text-lg font-semibold'>
              Platform Requests
            </CardTitle>
            <CardDescription>
              Filter requests by status to coordinate donations efficiently.
            </CardDescription>
          </div>

          <div className='flex flex-wrap items-center gap-1.5'>
            {STATUS_FILTERS.map((status) => (
              <button
                key={status}
                type='button'
                onClick={() => handleFilterChange(status)}
                aria-pressed={selectedStatus === status}
                className={cn(
                  'rounded-full border px-3 py-1 text-xs font-medium transition-colors',
                  selectedStatus === status
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground'
                )}
              >
                {status}
              </button>
            ))}
          </div>
        </CardHeader>

        <CardContent className='pt-6' aria-busy={isLoading}>
          {isLoading && requests.length === 0 ? (
            <div
              className='space-y-3'
              role='status'
              aria-live='polite'
              aria-label='Loading donation requests'
            >
              {[0, 1, 2, 3].map((item) => (
                <div
                  key={item}
                  className='rounded-xl border border-border/80 bg-background/60 p-4'
                >
                  <div className='space-y-2.5'>
                    <Skeleton className='h-4 w-44' />
                    <Skeleton className='h-3 w-full max-w-md' />
                    <Skeleton className='h-3 w-32' />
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
              <h3 className='mt-4 font-heading text-base font-semibold text-foreground'>
                Could not load donation requests
              </h3>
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
              title='No blood donation requests yet'
              description={
                selectedStatus === 'All'
                  ? 'Blood donation requests submitted by donors will appear here for status coordination.'
                  : `There are currently no requests with "${selectedStatus}" status.`
              }
            />
          ) : (
            <>
              <div
                className={cn(
                  'overflow-x-auto transition-opacity',
                  isFiltering && 'opacity-60'
                )}
              >
                <Table>
                  <TableHeader>
                    <TableRow className='hover:bg-transparent'>
                      <TableHead className='pl-0'>Recipient</TableHead>
                      <TableHead>Blood Group</TableHead>
                      <TableHead>Hospital Name</TableHead>
                      <TableHead>Location</TableHead>
                      <TableHead>Full Address</TableHead>
                      <TableHead>Donation Date</TableHead>
                      <TableHead>Donation Time</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className='pr-0 text-right'>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {requests.map((request) => {
                      const isUpdatingThisRow =
                        updatingStatus?.id === request.id
                      const isActionDisabled =
                        isLoading || Boolean(updatingStatus)

                      return (
                        <TableRow key={request.id}>
                          <TableCell className='pl-0 align-top'>
                            <span className='font-heading text-sm font-semibold text-foreground'>
                              {request.recipientName}
                            </span>
                          </TableCell>

                          <TableCell className='align-top'>
                            <span className='inline-flex items-center rounded-md bg-primary/10 px-2 py-0.5 font-heading text-xs font-bold text-primary'>
                              {request.bloodGroup}
                            </span>
                          </TableCell>

                          <TableCell className='whitespace-normal align-top'>
                            <p className='font-medium text-foreground'>
                              {request.hospitalName}
                            </p>
                          </TableCell>

                          <TableCell className='whitespace-normal align-top'>
                            <p className='inline-flex items-start gap-1 text-xs text-muted-foreground'>
                              <MapPin
                                className='mt-0.5 size-3.5 shrink-0'
                                aria-hidden='true'
                              />
                              <span>
                                {request.district}, {request.upazila}
                              </span>
                            </p>
                          </TableCell>

                          <TableCell className='whitespace-normal align-top'>
                            <p className='text-xs text-muted-foreground'>
                              {request.fullAddress}
                            </p>
                          </TableCell>

                          <TableCell className='align-top'>
                            <span className='inline-flex items-center gap-1 text-xs text-muted-foreground tabular-nums'>
                              <Calendar
                                className='size-3.5 shrink-0'
                                aria-hidden='true'
                              />
                              {request.donationDate}
                            </span>
                          </TableCell>

                          <TableCell className='align-top'>
                            <span className='text-xs text-muted-foreground tabular-nums'>
                              {request.donationTime}
                            </span>
                          </TableCell>

                          <TableCell className='align-top'>
                            <RequestStatusBadge
                              status={API_TO_DISPLAY_STATUS[request.status]}
                            />
                          </TableCell>

                          <TableCell className='pr-0 align-top'>
                            <div className='flex justify-end gap-2'>
                              {request.status === 'inprogress' ? (
                                <>
                                  <Button
                                    type='button'
                                    size='sm'
                                    className='gap-1.5'
                                    disabled={isActionDisabled}
                                    onClick={() =>
                                      handleStatusChange(request, 'done')
                                    }
                                  >
                                    {isUpdatingThisRow &&
                                    updatingStatus?.status === 'done' ? (
                                      <LoaderCircle
                                        className='size-3.5 animate-spin'
                                        aria-hidden='true'
                                      />
                                    ) : (
                                      <CheckCircle2
                                        className='size-3.5'
                                        aria-hidden='true'
                                      />
                                    )}
                                    Done
                                  </Button>
                                  <Button
                                    type='button'
                                    size='sm'
                                    variant='outline'
                                    className='gap-1.5'
                                    disabled={isActionDisabled}
                                    onClick={() =>
                                      handleStatusChange(request, 'canceled')
                                    }
                                  >
                                    {isUpdatingThisRow &&
                                    updatingStatus?.status === 'canceled' ? (
                                      <LoaderCircle
                                        className='size-3.5 animate-spin'
                                        aria-hidden='true'
                                      />
                                    ) : (
                                      <XCircle
                                        className='size-3.5'
                                        aria-hidden='true'
                                      />
                                    )}
                                    Cancel
                                  </Button>
                                </>
                              ) : (
                                <span
                                  className='text-xs text-muted-foreground'
                                  aria-hidden='true'
                                >
                                  &mdash;
                                </span>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              </div>

              {pagination.total > 0 && (
                <div className='mt-5 flex flex-col items-center justify-between gap-3 border-t border-border/60 pt-4 sm:flex-row'>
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
        </CardContent>
      </Card>
    </div>
  )
}

export default function AllBloodDonationRequestsPage() {
  return (
    <RoleGuard
      allowedRoles={['admin', 'volunteer']}
      requireActiveRoles={['admin', 'volunteer']}
    >
      <AllBloodDonationRequestsContent />
    </RoleGuard>
  )
}
