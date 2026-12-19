'use client'

import { useEffect, useId, useState, type ReactNode } from 'react'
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
  RefreshCw,
  Trash2,
  XCircle,
} from 'lucide-react'
import { toast } from 'sonner'

import { BloodGroupChip } from '@/components/shared/blood-group-label'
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Label } from '@/components/ui/label'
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
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  EmptyState,
  RequestStatusBadge,
} from '@/features/dashboards/components/dashboard-shared'
import type { DonationRequestStatus } from '@/features/dashboards/types'
import { EditDonationRequestDialog } from '@/features/donations/components/edit-donation-request-dialog'
import { ViewDonationRequestDialog } from '@/features/donations/components/view-donation-request-dialog'
import {
  deleteDonationRequest,
  DonationRequestApiError,
  getAllDonationRequests,
  updateDonationRequestStatus,
} from '@/features/donations/services/donations'
import {
  API_TO_DISPLAY_STATUS,
  DISPLAY_TO_API_STATUS,
  type DonationRequestApiStatus,
  type DonationRequestPagination,
  type DonationRequestRecord,
} from '@/features/donations/types'
import {
  BLOOD_GROUPS,
  formatBloodGroup,
  getBloodGroupAccessibleLabel,
} from '@/lib/blood-groups'
import { cn } from '@/lib/utils'

type StatusFilter = 'All' | DonationRequestStatus
type BloodGroupFilter = 'All' | (typeof BLOOD_GROUPS)[number]

const STATUS_FILTERS: readonly StatusFilter[] = [
  'All',
  'Pending',
  'inprogress',
  'Done',
  'Canceled',
]
const ALL_REQUEST_STATUSES: readonly DonationRequestApiStatus[] = [
  'pending',
  'inprogress',
  'done',
  'canceled',
]

interface StatusUpdateState {
  id: string
  status: DonationRequestApiStatus
}

interface PendingStatusChange {
  request: DonationRequestRecord
  status: DonationRequestApiStatus
}

type RequestWorkQueueVariant = 'dashboard' | 'all-requests'
type AllRequestsRole = 'admin' | 'volunteer'

interface RequestWorkQueueProps {
  title?: string
  description?: string
  pageSize?: number
  onStatusChanged?: () => void
  variant?: RequestWorkQueueVariant
  role?: AllRequestsRole
  showFilters?: boolean
  showPagination?: boolean
  headerAction?: ReactNode
}

function StatusActionButtons({
  request,
  updatingStatus,
  disabled,
  onRequestStatusChange,
}: {
  request: DonationRequestRecord
  updatingStatus: StatusUpdateState | null
  disabled: boolean
  onRequestStatusChange: (
    request: DonationRequestRecord,
    status: 'done' | 'canceled'
  ) => void
}) {
  const isUpdatingThisRow =
    updatingStatus?.id === request.id && updatingStatus.status === 'done'
  const isCancelingThisRow =
    updatingStatus?.id === request.id && updatingStatus.status === 'canceled'
  const isUpdating =
    updatingStatus?.id === request.id && updatingStatus !== null

  return (
    <div className='flex flex-wrap items-center gap-2'>
      <Button
        type='button'
        size='sm'
        className='gap-1.5'
        disabled={disabled}
        aria-label={`Mark donation request for ${request.recipientName} as done`}
        aria-busy={isUpdatingThisRow}
        onClick={() => onRequestStatusChange(request, 'done')}
      >
        {isUpdatingThisRow ? (
          <LoaderCircle className='size-3.5 animate-spin' aria-hidden='true' />
        ) : (
          <CheckCircle2 className='size-3.5' aria-hidden='true' />
        )}
        Done
      </Button>
      <Button
        type='button'
        size='sm'
        variant='outline'
        className='gap-1.5'
        disabled={disabled}
        aria-label={`Cancel donation request for ${request.recipientName}`}
        aria-busy={isCancelingThisRow}
        onClick={() => onRequestStatusChange(request, 'canceled')}
      >
        {isCancelingThisRow ? (
          <LoaderCircle className='size-3.5 animate-spin' aria-hidden='true' />
        ) : (
          <XCircle className='size-3.5' aria-hidden='true' />
        )}
        Cancel
      </Button>
      {isUpdating && <span className='sr-only'>Updating status…</span>}
    </div>
  )
}

function RequestRowActionsMenu({
  request,
  canManageRequests,
  updatingStatus,
  disabled,
  onView,
  onEdit,
  onDelete,
  onRequestStatusChange,
  showStatusActions = true,
  volunteerStatusActions = false,
}: {
  request: DonationRequestRecord
  canManageRequests: boolean
  updatingStatus: StatusUpdateState | null
  disabled: boolean
  onView: (request: DonationRequestRecord) => void
  onEdit: (request: DonationRequestRecord) => void
  onDelete: (request: DonationRequestRecord) => void
  onRequestStatusChange: (
    request: DonationRequestRecord,
    status: DonationRequestApiStatus
  ) => void
  showStatusActions?: boolean
  volunteerStatusActions?: boolean
}) {
  const isUpdatingThisRow = updatingStatus?.id === request.id

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            type='button'
            variant='ghost'
            size='icon-sm'
            className='text-muted-foreground hover:text-foreground'
            aria-label={`Open actions for ${request.recipientName}`}
            disabled={disabled}
          />
        }
      >
        {isUpdatingThisRow ? (
          <LoaderCircle className='size-4 animate-spin' aria-hidden='true' />
        ) : (
          <MoreHorizontal className='size-4' aria-hidden='true' />
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end' className='w-44'>
        <DropdownMenuItem
          onClick={() => onView(request)}
          aria-label={`View donation request for ${request.recipientName}`}
        >
          <Eye aria-hidden='true' />
          View
        </DropdownMenuItem>

        {canManageRequests && (
          <>
            <DropdownMenuItem
              onClick={() => onEdit(request)}
              aria-label={`Edit donation request for ${request.recipientName}`}
            >
              <Pencil aria-hidden='true' />
              Edit
            </DropdownMenuItem>
            <DropdownMenuItem
              variant='destructive'
              onClick={() => onDelete(request)}
              aria-label={`Delete donation request for ${request.recipientName}`}
            >
              <Trash2 aria-hidden='true' />
              Delete
            </DropdownMenuItem>
          </>
        )}

        {showStatusActions && request.status === 'inprogress' && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => onRequestStatusChange(request, 'done')}
              aria-label={`Mark donation request for ${request.recipientName} as done`}
            >
              <CheckCircle2 aria-hidden='true' />
              Done
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => onRequestStatusChange(request, 'canceled')}
              aria-label={`Cancel donation request for ${request.recipientName}`}
            >
              <XCircle aria-hidden='true' />
              Cancel
            </DropdownMenuItem>
          </>
        )}

        {volunteerStatusActions && (
          <>
            <DropdownMenuSeparator />
            {ALL_REQUEST_STATUSES.filter(
              (status) => status !== request.status
            ).map((status) => (
              <DropdownMenuItem
                key={status}
                onClick={() => onRequestStatusChange(request, status)}
                aria-label={`Change donation request for ${request.recipientName} to ${API_TO_DISPLAY_STATUS[status]}`}
              >
                {API_TO_DISPLAY_STATUS[status]}
              </DropdownMenuItem>
            ))}
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function RequestWorkQueue({
  title = 'Request Work Queue',
  description = 'Filter blood donation requests and update in-progress statuses.',
  pageSize = 10,
  onStatusChanged,
  variant = 'dashboard',
  role,
  showFilters = true,
  showPagination = true,
  headerAction,
}: RequestWorkQueueProps) {
  const bloodGroupFilterId = useId()
  const statusFilterLabelId = useId()
  const [selectedStatus, setSelectedStatus] =
    useState<StatusFilter>('All')
  const [selectedBloodGroup, setSelectedBloodGroup] =
    useState<BloodGroupFilter>('All')
  const [page, setPage] = useState(1)
  const [reloadKey, setReloadKey] = useState(0)
  const [requests, setRequests] = useState<DonationRequestRecord[]>([])
  const [pagination, setPagination] = useState<DonationRequestPagination>({
    page: 1,
    limit: pageSize,
    total: 0,
    totalPages: 1,
  })
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [announcement, setAnnouncement] = useState('')
  const [updatingStatus, setUpdatingStatus] =
    useState<StatusUpdateState | null>(null)
  const [pendingStatusChange, setPendingStatusChange] =
    useState<PendingStatusChange | null>(null)
  const [viewingRequest, setViewingRequest] =
    useState<DonationRequestRecord | null>(null)
  const [editingRequest, setEditingRequest] =
    useState<DonationRequestRecord | null>(null)
  const [deletingRequest, setDeletingRequest] =
    useState<DonationRequestRecord | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    let isActive = true

    getAllDonationRequests(
      {
        status:
          selectedStatus === 'All'
            ? undefined
            : DISPLAY_TO_API_STATUS[selectedStatus],
        bloodGroup:
          selectedBloodGroup === 'All' ? undefined : selectedBloodGroup,
        page,
        limit: pageSize,
      },
      controller.signal
    )
      .then((result) => {
        if (!isActive) return

        setRequests(result.requests)
        setPagination(result.pagination)
        setAnnouncement(
          result.pagination.total === 0
            ? 'No donation requests match the selected filters.'
            : `Showing ${result.requests.length} of ${result.pagination.total} donation ${
                result.pagination.total === 1 ? 'request' : 'requests'
              }.`
        )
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
  }, [selectedStatus, selectedBloodGroup, page, pageSize, reloadKey])

  function reloadCurrentPage() {
    setIsLoading(true)
    setError(null)
    setReloadKey((key) => key + 1)
  }

  function handleStatusFilterChange(status: StatusFilter) {
    if (status === selectedStatus) return
    setIsLoading(true)
    setError(null)
    setSelectedStatus(status)
    setPage(1)
  }

  function handleBloodGroupFilterChange(bloodGroup: BloodGroupFilter) {
    if (bloodGroup === selectedBloodGroup) return
    setIsLoading(true)
    setError(null)
    setSelectedBloodGroup(bloodGroup)
    setPage(1)
  }

  function resetFilters() {
    if (selectedStatus === 'All' && selectedBloodGroup === 'All') return
    setIsLoading(true)
    setError(null)
    setSelectedStatus('All')
    setSelectedBloodGroup('All')
    setPage(1)
  }

  function handlePageChange(nextPage: number) {
    setIsLoading(true)
    setError(null)
    setPage(nextPage)
  }

  async function handleConfirmStatusUpdate() {
    if (!pendingStatusChange) return

    const { request, status } = pendingStatusChange
    setUpdatingStatus({ id: request.id, status })

    try {
      await updateDonationRequestStatus(request.id, status)
      const statusMessage = isVolunteerAllRequestsView
        ? `Donation request for ${request.recipientName} status changed to ${API_TO_DISPLAY_STATUS[status]}.`
        : status === 'done'
          ? `Donation request for ${request.recipientName} marked as done.`
          : `Donation request for ${request.recipientName} canceled.`
      toast.success(statusMessage)
      setAnnouncement(statusMessage)
      setPendingStatusChange(null)
      onStatusChanged?.()

      const requestLeavesSelectedFilter =
        selectedStatus !== 'All' &&
        DISPLAY_TO_API_STATUS[selectedStatus] === request.status &&
        status !== request.status

      if (
        requestLeavesSelectedFilter &&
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
      setAnnouncement('Donation request status could not be updated.')
    } finally {
      setUpdatingStatus(null)
    }
  }

  async function handleDeleteConfirm() {
    if (!deletingRequest) return

    setIsDeleting(true)

    try {
      await deleteDonationRequest(deletingRequest.id)
      const message = 'Donation request deleted successfully.'
      toast.success(message)
      setAnnouncement(message)
      setDeletingRequest(null)
      onStatusChanged?.()

      if (requests.length === 1 && page > 1) {
        setIsLoading(true)
        setError(null)
        setPage((current) => current - 1)
      } else {
        reloadCurrentPage()
      }
    } catch (requestError) {
      const message =
        requestError instanceof DonationRequestApiError
          ? requestError.message
          : 'Unable to delete donation request. Please try again.'
      toast.error(message)
      setAnnouncement('Donation request could not be deleted.')
    } finally {
      setIsDeleting(false)
    }
  }

  const startItem =
    pagination.total === 0 ? 0 : (pagination.page - 1) * pagination.limit + 1
  const endItem = Math.min(pagination.page * pagination.limit, pagination.total)
  const isFiltering = isLoading && requests.length > 0
  const isFiltered = selectedStatus !== 'All' || selectedBloodGroup !== 'All'
  const isAllRequestsView = variant === 'all-requests'
  const canManageRequests = isAllRequestsView && role === 'admin'
  const isVolunteerAllRequestsView =
    isAllRequestsView && role === 'volunteer'
  const isUpdating = updatingStatus !== null
  const pendingStatusLabel = pendingStatusChange
    ? API_TO_DISPLAY_STATUS[pendingStatusChange.status]
    : null

  return (
    <Card className='border-border/80 bg-card shadow-none'>
      <CardHeader className='border-b border-border/60 pb-4'>
        {headerAction ? (
          <div className='flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'>
            <div>
              <CardTitle className='font-heading text-lg font-semibold'>
                {title}
              </CardTitle>
              <CardDescription>{description}</CardDescription>
            </div>
            {headerAction}
          </div>
        ) : (
          <>
            <CardTitle className='font-heading text-lg font-semibold'>
              {title}
            </CardTitle>
            <CardDescription>{description}</CardDescription>
          </>
        )}
      </CardHeader>

      <CardContent className='pt-6' aria-busy={isLoading}>
        <p
          role='status'
          aria-live='polite'
          aria-atomic='true'
          className='sr-only'
        >
          {announcement}
        </p>

        {showFilters && <div className='mb-5 flex flex-col gap-4 border-b border-border/60 pb-5 lg:flex-row lg:items-end lg:justify-between'>
          <div className='space-y-2'>
            <p
              id={statusFilterLabelId}
              className='text-label font-medium text-foreground'
            >
              Status
            </p>
            <div
              role='group'
              aria-labelledby={statusFilterLabelId}
              className='flex flex-wrap items-center gap-1.5'
            >
              {STATUS_FILTERS.map((status) => (
                <button
                  key={status}
                  type='button'
                  onClick={() => handleStatusFilterChange(status)}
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
          </div>

          <div className='flex flex-wrap items-end gap-3'>
            <div className='space-y-2'>
              <Label htmlFor={bloodGroupFilterId} className='text-label'>
                Blood group
              </Label>
              <Select
                value={selectedBloodGroup}
                onValueChange={(value) =>
                  handleBloodGroupFilterChange(
                    (value as BloodGroupFilter) ?? 'All'
                  )
                }
              >
                <SelectTrigger
                  id={bloodGroupFilterId}
                  className='h-10 w-full min-w-44 sm:w-48'
                  aria-label='Filter requests by blood group'
                >
                  <SelectValue placeholder='All blood groups' />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='All'>All blood groups</SelectItem>
                  {BLOOD_GROUPS.map((bloodGroup) => (
                    <SelectItem key={bloodGroup} value={bloodGroup}>
                      <span aria-hidden='true'>
                        {formatBloodGroup(bloodGroup)}
                      </span>
                      <span className='sr-only'>
                        {getBloodGroupAccessibleLabel(bloodGroup)}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {isFiltered && (
              <Button
                type='button'
                variant='ghost'
                size='sm'
                onClick={resetFilters}
                className='h-10'
              >
                Reset Filters
              </Button>
            )}
          </div>
        </div>}

        {isLoading && requests.length === 0 ? (
          <div
            className='space-y-3'
            role='status'
            aria-live='polite'
          >
            <span className='sr-only'>Loading donation requests…</span>
            {[0, 1, 2, 3].map((item) => (
              <div
                key={item}
                aria-hidden='true'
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
            icon={ClipboardList}
            title={
              isFiltered
                ? 'No matching donation requests'
                : 'No blood donation requests yet'
            }
            description={
              isFiltered
                ? 'No requests match the selected status and blood group filters. Reset the filters or choose different options.'
                : 'Blood donation requests submitted by donors will appear here for status coordination.'
            }
            action={
              isFiltered ? (
                <Button
                  type='button'
                  variant='outline'
                  size='sm'
                  onClick={resetFilters}
                >
                  Reset Filters
                </Button>
              ) : undefined
            }
          />
        ) : (
          <>
            {/* Mobile stacked request cards */}
            <ul
              className={cn(
                'space-y-3 transition-opacity md:hidden',
                isFiltering && 'opacity-60'
              )}
              aria-label='Donation request work queue cards'
            >
              {requests.map((request) => {
                const displayStatus = API_TO_DISPLAY_STATUS[request.status]
                const isUpdatingThisRow = updatingStatus?.id === request.id
                const isActionDisabled =
                  isLoading ||
                  Boolean(updatingStatus) ||
                  isDeleting ||
                  Boolean(editingRequest)

                return (
                  <li
                    key={request.id}
                    className={cn(
                      'rounded-xl border border-border/80 border-l-4 bg-background/60 p-4',
                      displayStatus === 'Pending' &&
                        'border-l-status-pending-fg',
                      displayStatus === 'inprogress' &&
                        'border-l-status-inprogress-fg',
                      displayStatus === 'Done' && 'border-l-status-done-fg',
                      displayStatus === 'Canceled' &&
                        'border-l-status-canceled-fg'
                    )}
                  >
                    <article
                      aria-labelledby={`mobile-request-${request.id}-recipient`}
                    >
                      <div className='flex items-start justify-between gap-3'>
                        <div className='min-w-0'>
                          <h3
                            id={`mobile-request-${request.id}-recipient`}
                            className='break-words font-heading text-base font-semibold text-foreground'
                          >
                            {request.recipientName}
                          </h3>
                          <p className='mt-0.5 break-words text-xs text-muted-foreground'>
                            {request.hospitalName}
                          </p>
                        </div>
                        <RequestStatusBadge status={displayStatus} />
                      </div>

                      <dl className='mt-3 grid grid-cols-1 gap-3 text-xs sm:grid-cols-2'>
                        <div>
                          <dt className='text-muted-foreground'>Blood group</dt>
                          <dd className='mt-1'>
                            <BloodGroupChip value={request.bloodGroup} />
                          </dd>
                        </div>
                        <div>
                          <dt className='text-muted-foreground'>Date &amp; time</dt>
                          <dd className='mt-1 inline-flex items-center gap-1 text-foreground tabular-nums'>
                            <Calendar
                              className='size-3.5 shrink-0 text-muted-foreground'
                              aria-hidden='true'
                            />
                            {request.donationDate} at {request.donationTime}
                          </dd>
                        </div>
                        <div className='sm:col-span-2'>
                          <dt className='text-muted-foreground'>Location</dt>
                          <dd className='mt-1 inline-flex items-start gap-1 text-foreground'>
                            <MapPin
                              className='mt-0.5 size-3.5 shrink-0 text-muted-foreground'
                              aria-hidden='true'
                            />
                            <span>
                              {request.district}, {request.upazila}
                            </span>
                          </dd>
                        </div>
                        <div className='sm:col-span-2'>
                          <dt className='text-muted-foreground'>
                            Full address
                          </dt>
                          <dd className='mt-1 break-words text-foreground'>
                            {request.fullAddress}
                          </dd>
                        </div>
                      </dl>

                      {isAllRequestsView ? (
                        <div className='mt-4 flex items-center justify-between gap-3 border-t border-border/60 pt-4'>
                          <p className='text-xs text-muted-foreground'>
                            Open actions for {request.recipientName}.
                          </p>
                          <div className='flex flex-wrap items-center justify-end gap-2'>
                            <RequestRowActionsMenu
                              request={request}
                              canManageRequests={canManageRequests}
                              showStatusActions={!isVolunteerAllRequestsView}
                              volunteerStatusActions={isVolunteerAllRequestsView}
                              updatingStatus={updatingStatus}
                              disabled={isActionDisabled}
                              onView={setViewingRequest}
                              onEdit={setEditingRequest}
                              onDelete={setDeletingRequest}
                              onRequestStatusChange={(requestRecord, status) =>
                                setPendingStatusChange({
                                  request: requestRecord,
                                  status,
                                })
                              }
                            />
                          </div>
                        </div>
                      ) : request.status === 'inprogress' ? (
                        <div className='mt-4 border-t border-border/60 pt-4'>
                          <StatusActionButtons
                            request={request}
                            updatingStatus={updatingStatus}
                            disabled={isActionDisabled}
                            onRequestStatusChange={(requestRecord, status) =>
                              setPendingStatusChange({
                                request: requestRecord,
                                status,
                              })
                            }
                          />
                          {isUpdatingThisRow && (
                            <span className='sr-only'>
                              Updating status for {request.recipientName}…
                            </span>
                          )}
                        </div>
                      ) : (
                        <p className='mt-4 border-t border-border/60 pt-3 text-xs text-muted-foreground'>
                          Status actions are available only while a request is
                          in progress.
                        </p>
                      )}
                    </article>
                  </li>
                )
              })}
            </ul>

            {/* Desktop request table */}
            <div
              className={cn(
                'hidden overflow-x-auto transition-opacity md:block',
                isFiltering && 'opacity-60'
              )}
            >
              <Table aria-label='Blood donation request work queue'>
                <TableCaption className='sr-only'>
                  Blood donation requests with status, location, donation date,
                  donation time, and allowed status actions.
                </TableCaption>
                <TableHeader>
                  <TableRow className='hover:bg-transparent'>
                    <TableHead scope='col' className='pl-0'>
                      Recipient
                    </TableHead>
                    <TableHead scope='col'>Blood Group</TableHead>
                    <TableHead scope='col'>Hospital Name</TableHead>
                    <TableHead scope='col'>Location</TableHead>
                    <TableHead scope='col'>Full Address</TableHead>
                    <TableHead scope='col'>Donation Date</TableHead>
                    <TableHead scope='col'>Donation Time</TableHead>
                    <TableHead scope='col'>Status</TableHead>
                    <TableHead scope='col' className='pr-0 text-right'>
                      Actions
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {requests.map((request) => {
                    const displayStatus = API_TO_DISPLAY_STATUS[request.status]
                    const isActionDisabled =
                      isLoading ||
                      Boolean(updatingStatus) ||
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
                          <BloodGroupChip value={request.bloodGroup} />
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
                          <RequestStatusBadge status={displayStatus} />
                        </TableCell>

                        <TableCell className='pr-0 align-top'>
                          <div className='flex justify-end'>
                            {isAllRequestsView ? (
                              <div className='flex flex-wrap items-center justify-end gap-2'>
                                <RequestRowActionsMenu
                                  request={request}
                                  canManageRequests={canManageRequests}
                                  showStatusActions={!isVolunteerAllRequestsView}
                                  volunteerStatusActions={isVolunteerAllRequestsView}
                                  updatingStatus={updatingStatus}
                                  disabled={isActionDisabled}
                                  onView={setViewingRequest}
                                  onEdit={setEditingRequest}
                                  onDelete={setDeletingRequest}
                                  onRequestStatusChange={(
                                    requestRecord,
                                    status
                                  ) =>
                                    setPendingStatusChange({
                                      request: requestRecord,
                                      status,
                                    })
                                  }
                                />
                              </div>
                            ) : request.status === 'inprogress' ? (
                              <StatusActionButtons
                                request={request}
                                updatingStatus={updatingStatus}
                                disabled={isActionDisabled}
                                onRequestStatusChange={(
                                  requestRecord,
                                  status
                                ) =>
                                  setPendingStatusChange({
                                    request: requestRecord,
                                    status,
                                  })
                                }
                              />
                            ) : (
                              <span className='text-xs text-muted-foreground'>
                                <span className='sr-only'>
                                  No status actions available for{' '}
                                  {request.recipientName}
                                </span>
                                <span aria-hidden='true'>&mdash;</span>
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

            {showPagination && pagination.total > 0 && (
              <nav
                aria-label='Donation request pagination'
                className='mt-5 flex flex-col items-center justify-between gap-3 border-t border-border/60 pt-4 sm:flex-row'
              >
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
              </nav>
            )}
          </>
        )}
      </CardContent>

      <Dialog
        open={Boolean(pendingStatusChange)}
        onOpenChange={(open) => {
          if (!open && !isUpdating) setPendingStatusChange(null)
        }}
      >
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle className='font-heading text-base font-semibold'>
              {isVolunteerAllRequestsView
                ? 'Update Donation Request Status'
                : pendingStatusChange?.status === 'done'
                  ? 'Mark Request as Done'
                  : 'Cancel Donation Request'}
            </DialogTitle>
            <DialogDescription>
              {isVolunteerAllRequestsView && pendingStatusChange ? (
                <>
                  Change the request for{' '}
                  {pendingStatusChange.request.recipientName} from{' '}
                  {API_TO_DISPLAY_STATUS[pendingStatusChange.request.status]} to{' '}
                  {pendingStatusLabel}?
                </>
              ) : pendingStatusChange?.status === 'done' ? (
                <>
                  Mark the donation request for{' '}
                  {pendingStatusChange.request.recipientName} as Done? This
                  updates the in-progress request to Done and cannot be undone
                  here.
                </>
              ) : (
                <>
                  Cancel the donation request for{' '}
                  {pendingStatusChange?.request.recipientName}? This updates
                  the in-progress request to Canceled and cannot be undone
                  here.
                </>
              )}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type='button'
              variant='outline'
              disabled={isUpdating}
              onClick={() => setPendingStatusChange(null)}
            >
              Go Back
            </Button>
            <Button
              type='button'
              variant={
                pendingStatusChange?.status === 'canceled'
                  ? 'destructive'
                  : 'default'
              }
              className='gap-1.5'
              disabled={isUpdating}
              aria-busy={isUpdating}
              onClick={handleConfirmStatusUpdate}
            >
              {isUpdating ? (
                <LoaderCircle
                  className='size-3.5 animate-spin'
                  aria-hidden='true'
                />
              ) : pendingStatusChange?.status !== 'canceled' ? (
                <CheckCircle2 className='size-3.5' aria-hidden='true' />
              ) : (
                <XCircle className='size-3.5' aria-hidden='true' />
              )}
              {isUpdating
                ? 'Updating…'
                : isVolunteerAllRequestsView
                  ? `Set to ${pendingStatusLabel}`
                  : pendingStatusChange?.status === 'done'
                    ? 'Mark as Done'
                    : 'Cancel Request'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {viewingRequest && (
        <ViewDonationRequestDialog
          key={viewingRequest.id}
          request={viewingRequest}
          onClose={() => setViewingRequest(null)}
        />
      )}

      {canManageRequests && editingRequest && (
        <EditDonationRequestDialog
          key={editingRequest.id}
          request={editingRequest}
          onClose={() => setEditingRequest(null)}
          onUpdated={reloadCurrentPage}
        />
      )}

      {canManageRequests && (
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
                    Deleting…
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
      )}
    </Card>
  )
}
