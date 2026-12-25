'use client'

import { useEffect, useState } from 'react'
import { useTranslations } from 'next-intl'
import {
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  Eye,
  LoaderCircle,
  MoreHorizontal,
  Pencil,
  RefreshCw,
  Trash2,
  XCircle,
} from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Skeleton } from '@/components/ui/skeleton'
import { EmptyState } from '@/features/dashboards/components/dashboard-shared'
import { EditDonationRequestDialog } from '@/features/donations/components/edit-donation-request-dialog'
import { ViewDonationRequestDialog } from '@/features/donations/components/view-donation-request-dialog'
import {
  deleteDonationRequest,
  DonationRequestApiError,
  getAllDonationRequests,
  updateDonationRequestStatus,
} from '@/features/donations/services/donations'
import { DISPLAY_TO_API_STATUS } from '@/features/donations/types'
import { RequestWorkQueueFilters } from '@/features/donations/components/request-work-queue-filters'
import { RequestWorkQueueDialogs } from '@/features/donations/components/request-work-queue-dialogs'
import { RequestWorkQueueMobile } from '@/features/donations/components/request-work-queue-mobile'
import { RequestWorkQueuePagination } from '@/features/donations/components/request-work-queue-pagination'
import { RequestWorkQueueTable } from '@/features/donations/components/request-work-queue-table'
import { cn } from '@/lib/utils'
import type {
  DonationRequestApiStatus,
  DonationRequestRecord,
} from '@/types/donation'
import type { Pagination } from '@/types/api'
import type {
  BloodGroupFilter,
  PendingStatusChange,
  RequestWorkQueueProps,
  StatusFilter,
  StatusUpdateState,
} from '@/features/donations/components/request-work-queue-types'

const ALL_REQUEST_STATUSES: readonly DonationRequestApiStatus[] = [
  'pending',
  'inprogress',
  'done',
  'canceled',
]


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
  const t = useTranslations('RequestWorkQueue')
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
        className='min-h-10 gap-1.5 md:min-h-7'
        disabled={disabled}
        aria-label={t('markDoneAria', { name: request.recipientName })}
        aria-busy={isUpdatingThisRow}
        onClick={() => onRequestStatusChange(request, 'done')}
      >
        {isUpdatingThisRow ? (
          <LoaderCircle className='size-3.5 animate-spin' aria-hidden='true' />
        ) : (
          <CheckCircle2 className='size-3.5' aria-hidden='true' />
        )}
        {t('done')}
      </Button>
      <Button
        type='button'
        size='sm'
        variant='outline'
        className='min-h-10 gap-1.5 md:min-h-7'
        disabled={disabled}
        aria-label={t('cancelAria', { name: request.recipientName })}
        aria-busy={isCancelingThisRow}
        onClick={() => onRequestStatusChange(request, 'canceled')}
      >
        {isCancelingThisRow ? (
          <LoaderCircle className='size-3.5 animate-spin' aria-hidden='true' />
        ) : (
          <XCircle className='size-3.5' aria-hidden='true' />
        )}
        {t('cancel')}
      </Button>
      {isUpdating && <span className='sr-only'>{t('updatingStatus')}</span>}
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
  animated = false,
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
  animated?: boolean
}) {
  const t = useTranslations('RequestWorkQueue')
  const tStatus = useTranslations('Status.donationRequest')
  const isUpdatingThisRow = updatingStatus?.id === request.id

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            type='button'
            variant='ghost'
            size='icon-sm'
            className={cn('min-h-10 min-w-10 text-muted-foreground hover:text-foreground md:min-h-7 md:min-w-7', animated && 'home-hover-button')}
            aria-label={t('openActionsAria', { name: request.recipientName })}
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
          aria-label={t('viewAria', { name: request.recipientName })}
        >
          <Eye aria-hidden='true' />
          {t('view')}
        </DropdownMenuItem>

        {canManageRequests && (
          <>
            <DropdownMenuItem
              onClick={() => onEdit(request)}
              aria-label={t('editAria', { name: request.recipientName })}
            >
              <Pencil aria-hidden='true' />
              {t('edit')}
            </DropdownMenuItem>
            <DropdownMenuItem
              variant='destructive'
              onClick={() => onDelete(request)}
              aria-label={t('deleteAria', { name: request.recipientName })}
            >
              <Trash2 aria-hidden='true' />
              {t('delete')}
            </DropdownMenuItem>
          </>
        )}

        {showStatusActions && request.status === 'inprogress' && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => onRequestStatusChange(request, 'done')}
              aria-label={t('markDoneAria', { name: request.recipientName })}
            >
              <CheckCircle2 aria-hidden='true' />
              {t('done')}
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => onRequestStatusChange(request, 'canceled')}
              aria-label={t('cancelAria', { name: request.recipientName })}
            >
              <XCircle aria-hidden='true' />
              {t('cancel')}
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
                aria-label={t('changeStatusAria', {
                  name: request.recipientName,
                  status: tStatus(status),
                })}
              >
                {tStatus(status)}
              </DropdownMenuItem>
            ))}
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function RequestWorkQueue({
  title,
  description,
  pageSize = 10,
  onStatusChanged,
  variant = 'dashboard',
  role,
  showFilters = true,
  showPagination = true,
  headerAction,
}: RequestWorkQueueProps) {
  const t = useTranslations('RequestWorkQueue')
  const tCommon = useTranslations('Dashboard.common')
  const tStatus = useTranslations('Status.donationRequest')
  const resolvedTitle = title ?? t('defaultTitle')
  const resolvedDescription = description ?? t('defaultDescription')
  const [selectedStatus, setSelectedStatus] =
    useState<StatusFilter>('All')
  const [selectedBloodGroup, setSelectedBloodGroup] =
    useState<BloodGroupFilter>('All')
  const [page, setPage] = useState(1)
  const [reloadKey, setReloadKey] = useState(0)
  const [requests, setRequests] = useState<DonationRequestRecord[]>([])
  const [pagination, setPagination] = useState<Pagination>({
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
            ? t('announceEmpty')
            : t(
                result.pagination.total === 1
                  ? 'announceCountOne'
                  : 'announceCountOther',
                {
                  shown: result.requests.length,
                  total: result.pagination.total,
                }
              )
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
  }, [selectedStatus, selectedBloodGroup, page, pageSize, reloadKey, t])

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
        ? t('statusUpdatedVolunteer', {
            name: request.recipientName,
            status: tStatus(status),
          })
        : status === 'done'
          ? t('statusMarkedDone', { name: request.recipientName })
          : t('statusCanceled', { name: request.recipientName })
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
          : t('statusUpdateError')
      )
      setAnnouncement(t('statusUpdateErrorAnnounce'))
    } finally {
      setUpdatingStatus(null)
    }
  }

  async function handleDeleteConfirm() {
    if (!deletingRequest) return

    setIsDeleting(true)

    try {
      await deleteDonationRequest(deletingRequest.id)
      const message = t('deleteSuccess')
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
          : t('deleteError')
      toast.error(message)
      setAnnouncement(t('deleteErrorAnnounce'))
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
  const animationKey = `${selectedStatus}-${selectedBloodGroup}-${page}-${reloadKey}`
  const canManageRequests = isAllRequestsView && role === 'admin'
  const isVolunteerAllRequestsView =
    isAllRequestsView && role === 'volunteer'
  const isUpdating = updatingStatus !== null
  const pendingStatusLabel = pendingStatusChange
    ? tStatus(pendingStatusChange.status)
    : null

  function openStatusDialog(
    request: DonationRequestRecord,
    status: DonationRequestApiStatus
  ) {
    setPendingStatusChange({ request, status })
  }

  function renderMobileActions(request: DonationRequestRecord) {
    const isUpdatingThisRow = updatingStatus?.id === request.id
    const isActionDisabled =
      isLoading || Boolean(updatingStatus) || isDeleting || Boolean(editingRequest)

    if (isAllRequestsView) {
      return (
        <div className='mt-4 flex items-center justify-between gap-3 border-t border-border/60 pt-4'>
          <p className='text-xs text-muted-foreground'>
            {t('mobileOpenActions', { name: request.recipientName })}
          </p>
          <div className='flex flex-wrap items-center justify-end gap-2'>
            <RequestRowActionsMenu
              request={request}
              canManageRequests={canManageRequests}
              showStatusActions={false}
              volunteerStatusActions={isVolunteerAllRequestsView}
              animated={isAllRequestsView}
              updatingStatus={updatingStatus}
              disabled={isActionDisabled}
              onView={setViewingRequest}
              onEdit={setEditingRequest}
              onDelete={setDeletingRequest}
              onRequestStatusChange={openStatusDialog}
            />
          </div>
        </div>
      )
    }

    if (request.status === 'inprogress') {
      return (
        <div className='mt-4 border-t border-border/60 pt-4'>
          <StatusActionButtons
            request={request}
            updatingStatus={updatingStatus}
            disabled={isActionDisabled}
            onRequestStatusChange={openStatusDialog}
          />
          {isUpdatingThisRow && (
            <span className='sr-only'>
              {t('updatingStatusFor', { name: request.recipientName })}
            </span>
          )}
        </div>
      )
    }

    return (
      <p className='mt-4 border-t border-border/60 pt-3 text-xs text-muted-foreground'>
        {t('mobileStatusOnlyInprogress')}
      </p>
    )
  }

  function renderDesktopActions(request: DonationRequestRecord) {
    const isActionDisabled =
      isLoading || Boolean(updatingStatus) || isDeleting || Boolean(editingRequest)

    if (isAllRequestsView) {
      return (
        <div className='flex flex-wrap items-center justify-end gap-2'>
          <RequestRowActionsMenu
            request={request}
            canManageRequests={canManageRequests}
            showStatusActions={false}
            volunteerStatusActions={isVolunteerAllRequestsView}
            animated={isAllRequestsView}
            updatingStatus={updatingStatus}
            disabled={isActionDisabled}
            onView={setViewingRequest}
            onEdit={setEditingRequest}
            onDelete={setDeletingRequest}
            onRequestStatusChange={openStatusDialog}
          />
        </div>
      )
    }

    if (request.status === 'inprogress') {
      return (
        <StatusActionButtons
          request={request}
          updatingStatus={updatingStatus}
          disabled={isActionDisabled}
          onRequestStatusChange={openStatusDialog}
        />
      )
    }

    return (
      <span className='text-xs text-muted-foreground'>
        <span className='sr-only'>
          {t('noStatusActionsAria', { name: request.recipientName })}
        </span>
        <span aria-hidden='true'>&mdash;</span>
      </span>
    )
  }

  return (
    <Card className={cn('border-border/80 bg-card shadow-none', isAllRequestsView && 'home-reveal')}>
      <CardHeader className={cn('border-b border-border/60 pb-4', isAllRequestsView && 'home-reveal')}>
        {headerAction ? (
          <div className='flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'>
            <div>
              <CardTitle className='font-heading text-lg font-semibold'>
                {resolvedTitle}
              </CardTitle>
              <CardDescription>{resolvedDescription}</CardDescription>
            </div>
            {headerAction}
          </div>
        ) : (
          <>
            <CardTitle className='font-heading text-lg font-semibold'>
              {resolvedTitle}
            </CardTitle>
            <CardDescription>{resolvedDescription}</CardDescription>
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

        {showFilters && (
          <RequestWorkQueueFilters
            selectedStatus={selectedStatus}
            selectedBloodGroup={selectedBloodGroup}
            isFiltered={isFiltered}
            onStatusChange={handleStatusFilterChange}
            onBloodGroupChange={handleBloodGroupFilterChange}
            onReset={resetFilters}
            animated={isAllRequestsView}
          />
        )}
        {isLoading && requests.length === 0 ? (
          <div
            className={cn('space-y-3', isAllRequestsView && 'home-reveal')}
            role='status'
            aria-live='polite'
          >
            <span className='sr-only'>{t('loading')}</span>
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
            className={cn('flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/25 px-6 py-10 text-center', isAllRequestsView && 'home-reveal')}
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
              onClick={reloadCurrentPage}
              className={cn('mt-5 min-h-10 gap-2 md:min-h-7', isAllRequestsView && 'home-hover-button')}
            >
              <RefreshCw className='size-3.5' aria-hidden='true' />
              {tCommon('tryAgain')}
            </Button>
          </div>
        ) : requests.length === 0 ? (
          <div className={isAllRequestsView ? 'home-reveal' : undefined}>
            <EmptyState
              icon={ClipboardList}
              title={
                isFiltered
                  ? t('emptyFilteredTitle')
                  : t('emptyTitle')
              }
              description={
                isFiltered
                  ? t('emptyFilteredDescription')
                  : t('emptyDescription')
              }
              action={
                isFiltered ? (
                  <Button
                    type='button'
                    variant='outline'
                    size='sm'
                    onClick={resetFilters}
                    className={cn('min-h-10 md:min-h-7', isAllRequestsView && 'home-hover-button')}
                  >
                    {t('resetFilters')}
                  </Button>
                ) : undefined
              }
            />
          </div>
        ) : (
          <>
            <RequestWorkQueueMobile
              key={isAllRequestsView ? animationKey : undefined}
              requests={requests}
              isRefreshing={isFiltering}
              renderActions={renderMobileActions}
              animated={isAllRequestsView}
            />

            <RequestWorkQueueTable
              key={isAllRequestsView ? animationKey : undefined}
              requests={requests}
              isRefreshing={isFiltering}
              renderActions={renderDesktopActions}
              animated={isAllRequestsView}
            />
            {showPagination && pagination.total > 0 && (
              <RequestWorkQueuePagination
                page={page}
                pagination={pagination}
                isLoading={isLoading}
                startItem={startItem}
                endItem={endItem}
                onPageChange={handlePageChange}
                animated={isAllRequestsView}
              />
            )}
          </>
        )}
      </CardContent>

      <RequestWorkQueueDialogs
        pendingStatusChange={pendingStatusChange}
        deletingRequest={deletingRequest}
        pendingStatusLabel={pendingStatusLabel}
        isVolunteerAllRequestsView={isVolunteerAllRequestsView}
        isUpdating={isUpdating}
        isDeleting={isDeleting}
        canManageRequests={canManageRequests}
        onCloseStatus={() => setPendingStatusChange(null)}
        onConfirmStatus={handleConfirmStatusUpdate}
        onCloseDelete={() => setDeletingRequest(null)}
        onConfirmDelete={handleDeleteConfirm}
      />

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
    </Card>
  )
}
