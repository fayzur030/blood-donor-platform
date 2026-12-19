'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Eye,
  LoaderCircle,
  MapPin,
  MoreHorizontal,
  Pencil,
  PlusCircle,
  RefreshCw,
  Trash2,
  XCircle,
} from 'lucide-react'
import { toast } from 'sonner'

import { Button, buttonVariants } from '@/components/ui/button'
import RoleGuard from '@/components/auth/RoleGuard'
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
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
import type { DonationRequestStatus } from '@/features/dashboards/types'
import {
  EmptyState,
  RequestStatusBadge,
} from '@/features/dashboards/components/dashboard-shared'
import { EditDonationRequestDialog } from '@/features/donations/components/edit-donation-request-dialog'
import {
  deleteDonationRequest,
  DonationRequestApiError,
  getMyDonationRequests,
  updateDonationRequestStatus,
} from '@/features/donations/services/donations'
import {
  API_TO_DISPLAY_STATUS,
  DISPLAY_TO_API_STATUS,
  type DonationRequestPagination,
  type DonationRequestRecord,
} from '@/features/donations/types'

type StatusFilter = 'All' | DonationRequestStatus

const STATUS_FILTERS: StatusFilter[] = [
  'All',
  'Pending',
  'inprogress',
  'Done',
  'Canceled',
]

const PAGE_LIMIT = 5

interface StatusUpdateState {
  id: string
  status: 'done' | 'canceled'
}

function DonationRequestsTableHeader() {
  return (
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
  )
}

function ViewDonationRequestDialog({
  request,
  onClose,
}: {
  request: DonationRequestRecord
  onClose: () => void
}) {
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
    >
      <DialogContent className='max-h-[90vh] overflow-y-auto sm:max-w-lg'>
        <DialogHeader>
          <DialogTitle className='font-heading text-lg font-semibold'>
            Donation Request Details
          </DialogTitle>
          <DialogDescription>
            Full details for the request for {request.recipientName}.
          </DialogDescription>
        </DialogHeader>

        <div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
          <div className='space-y-1'>
            <p className='text-xs font-medium text-muted-foreground'>
              Recipient
            </p>
            <p className='text-sm font-semibold text-foreground'>
              {request.recipientName}
            </p>
          </div>

          <div className='space-y-1'>
            <p className='text-xs font-medium text-muted-foreground'>
              Blood Group
            </p>
            <span className='inline-flex items-center rounded-md bg-primary/10 px-2 py-0.5 font-heading text-xs font-bold text-primary'>
              {request.bloodGroup}
            </span>
          </div>

          <div className='space-y-1'>
            <p className='text-xs font-medium text-muted-foreground'>Status</p>
            <RequestStatusBadge
              status={API_TO_DISPLAY_STATUS[request.status]}
            />
          </div>

          <div className='space-y-1'>
            <p className='text-xs font-medium text-muted-foreground'>
              Date &amp; Time
            </p>
            <p className='text-sm text-foreground tabular-nums'>
              {request.donationDate} at {request.donationTime}
            </p>
          </div>

          <div className='space-y-1 sm:col-span-2'>
            <p className='text-xs font-medium text-muted-foreground'>
              Hospital
            </p>
            <p className='text-sm text-foreground'>{request.hospitalName}</p>
          </div>

          <div className='space-y-1 sm:col-span-2'>
            <p className='text-xs font-medium text-muted-foreground'>
              Location
            </p>
            <p className='text-sm text-foreground'>
              {request.fullAddress}, {request.upazila}, {request.district}
            </p>
          </div>

          <div className='space-y-1 sm:col-span-2'>
            <p className='text-xs font-medium text-muted-foreground'>
              Request Message
            </p>
            <p className='whitespace-pre-line text-sm text-muted-foreground'>
              {request.requestMessage}
            </p>
          </div>
        </div>

        <DialogFooter>
          <Button type='button' variant='outline' onClick={onClose}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function MyDonationRequestsContent() {
  const [selectedStatus, setSelectedStatus] = useState<StatusFilter>('All')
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
  const [viewingRequest, setViewingRequest] =
    useState<DonationRequestRecord | null>(null)
  const [editingRequest, setEditingRequest] =
    useState<DonationRequestRecord | null>(null)
  const [deletingRequest, setDeletingRequest] =
    useState<DonationRequestRecord | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [updatingStatus, setUpdatingStatus] =
    useState<StatusUpdateState | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    let isActive = true

    getMyDonationRequests(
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
            : 'Unable to load your donation requests. Please try again.'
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

  function handleFilterChange(status: StatusFilter) {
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
      reloadCurrentPage()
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

  async function handleDeleteConfirm() {
    if (!deletingRequest) return

    setIsDeleting(true)

    try {
      await deleteDonationRequest(deletingRequest.id)
      toast.success('Donation request deleted successfully.')
      setDeletingRequest(null)

      if (requests.length === 1 && page > 1) {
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
          : 'Unable to delete donation request. Please try again.'
      )
    } finally {
      setIsDeleting(false)
    }
  }

  const startItem =
    pagination.total === 0 ? 0 : (pagination.page - 1) * pagination.limit + 1
  const endItem = Math.min(pagination.page * pagination.limit, pagination.total)
  const isFiltering = isLoading && requests.length > 0

  return (
    <div className='space-y-6'>
      <div className='flex flex-col justify-between gap-4 sm:flex-row sm:items-center'>
        <div>
          <h1 className='font-heading text-2xl font-semibold tracking-tight text-foreground'>
            My Donation Requests
          </h1>
          <p className='mt-1 text-body-sm text-muted-foreground'>
            Track, edit, or manage the blood donation requests you have created.
          </p>
        </div>

        <Link
          href='/dashboard/create-donation-request'
          className={cn(
            buttonVariants({ variant: 'default', size: 'default' }),
            'gap-2 self-start sm:self-auto'
          )}
        >
          <PlusCircle className='size-4' aria-hidden='true' />
          Create Donation Request
        </Link>
      </div>

      <Card className='border-border/80 bg-card shadow-none'>
        <CardHeader className='flex flex-col justify-between gap-4 border-b border-border/60 pb-4 sm:flex-row sm:items-center'>
          <div>
            <CardTitle className='font-heading text-lg font-semibold'>
              Request History
            </CardTitle>
            <CardDescription>
              Filter your donation requests by current status.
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
              role='status'
              aria-live='polite'
              aria-label='Loading donation requests'
            >
              <Table>
                <DonationRequestsTableHeader />
                <TableBody>
                  {[0, 1, 2, 3, 4].map((item) => (
                    <TableRow key={item} className='hover:bg-transparent'>
                      <TableCell className='pl-0'>
                        <Skeleton className='h-4 w-28' />
                      </TableCell>
                      <TableCell>
                        <Skeleton className='h-5 w-10 rounded-md' />
                      </TableCell>
                      <TableCell>
                        <Skeleton className='h-4 w-40' />
                      </TableCell>
                      <TableCell>
                        <div className='space-y-1.5'>
                          <Skeleton className='h-3 w-24' />
                          <Skeleton className='h-3 w-20' />
                        </div>
                      </TableCell>
                      <TableCell>
                        <Skeleton className='h-4 w-32' />
                      </TableCell>
                      <TableCell>
                        <Skeleton className='h-4 w-24' />
                      </TableCell>
                      <TableCell>
                        <Skeleton className='h-4 w-16' />
                      </TableCell>
                      <TableCell>
                        <Skeleton className='h-5 w-20 rounded-full' />
                      </TableCell>
                      <TableCell className='pr-0'>
                        <div className='flex justify-end'>
                          <Skeleton className='size-7 rounded-md' />
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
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
                Could not load your donation requests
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
              icon={ClipboardList}
              title='No donation requests found'
              description={
                selectedStatus === 'All'
                  ? "You haven't created any blood donation requests yet. Create your first request to connect with nearby donors."
                  : `You don't have any donation requests with "${selectedStatus}" status.`
              }
              action={
                <Link
                  href='/dashboard/create-donation-request'
                  className={cn(
                    buttonVariants({ variant: 'default', size: 'sm' }),
                    'gap-2'
                  )}
                >
                  <PlusCircle className='size-4' aria-hidden='true' />
                  Create Donation Request
                </Link>
              }
            />
          ) : (
            <>
              <div
                className={cn(
                  'transition-opacity',
                  isFiltering && 'opacity-60'
                )}
              >
                <Table>
                  <DonationRequestsTableHeader />
                  <TableBody>
                    {requests.map((request) => {
                      const isUpdatingStatus = updatingStatus?.id === request.id
                      const isActionDisabled =
                        isLoading ||
                        isUpdatingStatus ||
                        isDeleting ||
                        Boolean(editingRequest)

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
                            <div className='flex justify-end'>
                              <DropdownMenu>
                                <DropdownMenuTrigger
                                  render={
                                    <Button
                                      type='button'
                                      variant='ghost'
                                      size='icon-sm'
                                      className='text-muted-foreground hover:text-foreground'
                                      aria-label={`Open actions for ${request.recipientName}`}
                                      disabled={isActionDisabled}
                                    />
                                  }
                                >
                                  {isUpdatingStatus ? (
                                    <LoaderCircle
                                      className='size-4 animate-spin'
                                      aria-hidden='true'
                                    />
                                  ) : (
                                    <MoreHorizontal
                                      className='size-4'
                                      aria-hidden='true'
                                    />
                                  )}
                                </DropdownMenuTrigger>
                                <DropdownMenuContent
                                  align='end'
                                  className='w-40'
                                >
                                  <DropdownMenuItem
                                    onClick={() => setViewingRequest(request)}
                                  >
                                    <Eye aria-hidden='true' />
                                    View
                                  </DropdownMenuItem>
                                  <DropdownMenuItem
                                    onClick={() => setEditingRequest(request)}
                                  >
                                    <Pencil aria-hidden='true' />
                                    Edit
                                  </DropdownMenuItem>
                                  <DropdownMenuItem
                                    variant='destructive'
                                    onClick={() => setDeletingRequest(request)}
                                  >
                                    <Trash2 aria-hidden='true' />
                                    Delete
                                  </DropdownMenuItem>
                                  {request.status === 'inprogress' && (
                                    <>
                                      <DropdownMenuSeparator />
                                      <DropdownMenuItem
                                        onClick={() =>
                                          handleStatusChange(request, 'done')
                                        }
                                      >
                                        <CheckCircle2 aria-hidden='true' />
                                        Done
                                      </DropdownMenuItem>
                                      <DropdownMenuItem
                                        onClick={() =>
                                          handleStatusChange(
                                            request,
                                            'canceled'
                                          )
                                        }
                                      >
                                        <XCircle aria-hidden='true' />
                                        Cancel
                                      </DropdownMenuItem>
                                    </>
                                  )}
                                </DropdownMenuContent>
                              </DropdownMenu>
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

      {viewingRequest && (
        <ViewDonationRequestDialog
          key={viewingRequest.id}
          request={viewingRequest}
          onClose={() => setViewingRequest(null)}
        />
      )}

      {editingRequest && (
        <EditDonationRequestDialog
          key={editingRequest.id}
          request={editingRequest}
          onClose={() => setEditingRequest(null)}
          onUpdated={reloadCurrentPage}
        />
      )}

      <Dialog
        open={Boolean(deletingRequest)}
        onOpenChange={(open) => {
          if (!open && !isDeleting) setDeletingRequest(null)
        }}
      >
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle className='font-heading text-base font-semibold'>
              Delete Donation Request
            </DialogTitle>
            <DialogDescription>
              Are you sure you want to delete the request for{' '}
              {deletingRequest?.recipientName}? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type='button'
              variant='outline'
              disabled={isDeleting}
              onClick={() => setDeletingRequest(null)}
            >
              Keep Request
            </Button>
            <Button
              type='button'
              variant='destructive'
              className='gap-1.5'
              disabled={isDeleting}
              aria-busy={isDeleting}
              onClick={handleDeleteConfirm}
            >
              {isDeleting ? (
                <>
                  <LoaderCircle
                    className='size-3.5 animate-spin'
                    aria-hidden='true'
                  />
                  Deleting...
                </>
              ) : (
                <>
                  <Trash2 className='size-3.5' aria-hidden='true' />
                  Delete Request
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default function MyDonationRequestsPage() {
  return (
    <RoleGuard allowedRoles={['donor']} requireActiveRoles={['donor']}>
      <MyDonationRequestsContent />
    </RoleGuard>
  )
}
