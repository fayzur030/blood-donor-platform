'use client'

import { useEffect, useState } from 'react'
import { Link } from '@/i18n/navigation'
import { useLocale, useTranslations } from 'next-intl'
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

import { BloodGroupChip } from '@/components/shared/blood-group-label'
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
import type { Pagination } from '@/types/api'
import type {
  DonationRequestRecord,
  DonationRequestStatus,
} from '@/types/donation'
import {
  EmptyState,
  RequestStatusBadge,
} from '@/features/dashboards/components/dashboard-shared'
import { EditDonationRequestDialog } from '@/features/donations/components/edit-donation-request-dialog'
import { ViewDonationRequestDialog } from '@/features/donations/components/view-donation-request-dialog'
import {
  deleteDonationRequest,
  DonationRequestApiError,
  getMyDonationRequests,
  updateDonationRequestStatus,
} from '@/features/donations/services/donations'
import { getLocationDisplayName } from '@/features/auth/data/bangladesh-locations-bn'
import { formatClockTime, formatDate, formatNumber } from '@/i18n/format'
import { resolveAppLocale } from '@/i18n/locales'
import { API_TO_DISPLAY_STATUS, DISPLAY_TO_API_STATUS } from '@/features/donations/types'

type StatusFilter = 'All' | DonationRequestStatus

const STATUS_FILTERS: StatusFilter[] = [
  'All',
  'Pending',
  'inprogress',
  'Done',
  'Canceled',
]

const STATUS_FILTER_KEYS: Record<
  Exclude<StatusFilter, 'All'>,
  'pending' | 'inprogress' | 'done' | 'canceled'
> = {
  Pending: 'pending',
  inprogress: 'inprogress',
  Done: 'done',
  Canceled: 'canceled',
}

const PAGE_LIMIT = 5

interface StatusUpdateState {
  id: string
  status: 'done' | 'canceled'
}

function DonationRequestsTableHeader() {
  const tQueue = useTranslations('RequestWorkQueue')

  return (
    <TableHeader>
      <TableRow className='hover:bg-transparent'>
        <TableHead className='pl-0'>{tQueue('colRecipient')}</TableHead>
        <TableHead>{tQueue('colBloodGroup')}</TableHead>
        <TableHead>{tQueue('colHospital')}</TableHead>
        <TableHead>{tQueue('colLocation')}</TableHead>
        <TableHead>{tQueue('colFullAddress')}</TableHead>
        <TableHead>{tQueue('colDonationDate')}</TableHead>
        <TableHead>{tQueue('colDonationTime')}</TableHead>
        <TableHead>{tQueue('colStatus')}</TableHead>
        <TableHead className='pr-0 text-right'>{tQueue('colActions')}</TableHead>
      </TableRow>
    </TableHeader>
  )
}

function DonationRequestActions({
  request,
  isUpdatingStatus,
  disabled,
  onView,
  onEdit,
  onDelete,
  onStatusChange,
}: {
  request: DonationRequestRecord
  isUpdatingStatus: boolean
  disabled: boolean
  onView: (request: DonationRequestRecord) => void
  onEdit: (request: DonationRequestRecord) => void
  onDelete: (request: DonationRequestRecord) => void
  onStatusChange: (
    request: DonationRequestRecord,
    status: 'done' | 'canceled'
  ) => void
}) {
  const tQueue = useTranslations('RequestWorkQueue')

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            type='button'
            variant='ghost'
            size='icon-sm'
            className='min-h-10 min-w-10 text-muted-foreground hover:text-foreground md:min-h-7 md:min-w-7'
            aria-label={tQueue('openActionsAria', {
              name: request.recipientName,
            })}
            disabled={disabled}
          />
        }
      >
        {isUpdatingStatus ? (
          <LoaderCircle
            className='size-4 animate-spin'
            aria-hidden='true'
          />
        ) : (
          <MoreHorizontal className='size-4' aria-hidden='true' />
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end' className='w-40'>
        <DropdownMenuItem onClick={() => onView(request)}>
          <Eye aria-hidden='true' />
          {tQueue('view')}
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => onEdit(request)}>
          <Pencil aria-hidden='true' />
          {tQueue('edit')}
        </DropdownMenuItem>
        <DropdownMenuItem
          variant='destructive'
          onClick={() => onDelete(request)}
        >
          <Trash2 aria-hidden='true' />
          {tQueue('delete')}
        </DropdownMenuItem>
        {request.status === 'inprogress' && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => onStatusChange(request, 'done')}
            >
              <CheckCircle2 aria-hidden='true' />
              {tQueue('done')}
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => onStatusChange(request, 'canceled')}
            >
              <XCircle aria-hidden='true' />
              {tQueue('cancel')}
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function MyDonationRequestsContent() {
  const t = useTranslations('Dashboard.myRequestsPage')
  const tDash = useTranslations('Dashboard')
  const tCommon = useTranslations('Dashboard.common')
  const tStatus = useTranslations('Status.donationRequest')
  const tQueue = useTranslations('RequestWorkQueue')
  const locale = resolveAppLocale(useLocale())
  const [selectedStatus, setSelectedStatus] = useState<StatusFilter>('All')
  const [page, setPage] = useState(1)
  const [reloadKey, setReloadKey] = useState(0)
  const [requests, setRequests] = useState<DonationRequestRecord[]>([])
  const [pagination, setPagination] = useState<Pagination>({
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
  }, [selectedStatus, page, reloadKey, t])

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
          ? tQueue('statusMarkedDoneSimple')
          : tQueue('statusCanceledSimple')
      )
      reloadCurrentPage()
    } catch (requestError) {
      toast.error(
        requestError instanceof DonationRequestApiError
          ? requestError.message
          : tQueue('statusUpdateError')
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
      toast.success(tQueue('deleteSuccess'))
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
          : tQueue('deleteError')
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
            {t('title')}
          </h1>
          <p className='mt-1 text-body-sm text-muted-foreground'>
            {t('description')}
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
          {tDash('createNormalRequest')}
        </Link>
      </div>

      <Card className='border-border/80 bg-card shadow-none'>
        <CardHeader className='flex flex-col justify-between gap-4 border-b border-border/60 pb-4 sm:flex-row sm:items-center'>
          <div>
            <CardTitle className='font-heading text-lg font-semibold'>
              {t('historyTitle')}
            </CardTitle>
            <CardDescription>
              {t('historyDescription')}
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
                  'cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition-colors',
                  selectedStatus === status
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground'
                )}
              >
                {status === 'All' ? tCommon('all') : tStatus(STATUS_FILTER_KEYS[status])}
              </button>
            ))}
          </div>
        </CardHeader>

        <CardContent className='pt-6' aria-busy={isLoading}>
          {isLoading && requests.length === 0 ? (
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
                    <Skeleton className='h-5 w-36' />
                    <Skeleton className='h-4 w-48 max-w-full' />
                    <Skeleton className='h-5 w-20 rounded-full' />
                  </div>
                ))}
              </div>
              <div className='hidden md:block'>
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
                onClick={reloadCurrentPage}
                className='mt-5 gap-2'
              >
                <RefreshCw className='size-3.5' aria-hidden='true' />
                {tCommon('tryAgain')}
              </Button>
            </div>
          ) : requests.length === 0 ? (
            <EmptyState
              icon={ClipboardList}
              title={t('emptyTitle')}
              description={
                selectedStatus === 'All'
                  ? t('emptyAllDescription')
                  : t('emptyFilteredDescription', {
                      status: tStatus(STATUS_FILTER_KEYS[selectedStatus]),
                    })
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
                  {tDash('createNormalRequest')}
                </Link>
              }
            />
          ) : (
            <>
              <div
                className={cn(
                  'space-y-3 transition-opacity md:hidden',
                  isFiltering && 'opacity-60'
                )}
              >
                {requests.map((request) => {
                  const isUpdatingStatus = updatingStatus?.id === request.id
                  const isActionDisabled =
                    isLoading ||
                    isUpdatingStatus ||
                    isDeleting ||
                    Boolean(editingRequest)

                  return (
                    <div
                      key={request.id}
                      className='rounded-xl border border-border/80 bg-background/60 p-4'
                    >
                      <div className='flex items-start justify-between gap-3'>
                        <div className='min-w-0'>
                          <p className='break-words font-heading text-base font-semibold text-foreground'>
                            {request.recipientName}
                          </p>
                          <p className='mt-0.5 break-words text-xs text-muted-foreground'>
                            {request.hospitalName}
                          </p>
                        </div>
                        <RequestStatusBadge
                          status={API_TO_DISPLAY_STATUS[request.status]}
                        />
                      </div>

                      <dl className='mt-3 grid grid-cols-1 gap-3 text-xs sm:grid-cols-2'>
                        <div>
                          <dt className='text-muted-foreground'>
                            {tQueue('colBloodGroup')}
                          </dt>
                          <dd className='mt-1'>
                            <BloodGroupChip
                              value={request.bloodGroup}
                              locale={locale}
                            />
                          </dd>
                        </div>
                        <div>
                          <dt className='text-muted-foreground'>
                            {tQueue('colDateTime')}
                          </dt>
                          <dd className='mt-1 inline-flex items-center gap-1 text-foreground tabular-nums'>
                            <Calendar
                              className='size-3.5 shrink-0 text-muted-foreground'
                              aria-hidden='true'
                            />
                            {tQueue('dateAtTime', {
                              date: formatDate(
                                request.donationDate,
                                locale
                              ),
                              time: formatClockTime(
                                request.donationTime,
                                locale
                              ),
                            })}
                          </dd>
                        </div>
                        <div className='sm:col-span-2'>
                          <dt className='text-muted-foreground'>
                            {tQueue('colLocation')}
                          </dt>
                          <dd className='mt-1 inline-flex items-start gap-1 text-foreground'>
                            <MapPin
                              className='mt-0.5 size-3.5 shrink-0 text-muted-foreground'
                              aria-hidden='true'
                            />
                            <span>
                              {getLocationDisplayName(
                                request.upazila,
                                request.district,
                                locale
                              )}
                            </span>
                          </dd>
                        </div>
                        <div className='sm:col-span-2'>
                          <dt className='text-muted-foreground'>
                            {tQueue('colFullAddress')}
                          </dt>
                          <dd className='mt-1 break-words text-foreground'>
                            {request.fullAddress}
                          </dd>
                        </div>
                      </dl>

                      <div className='mt-4 flex items-center justify-end gap-2 border-t border-border/60 pt-4'>
                        <DonationRequestActions
                          request={request}
                          isUpdatingStatus={isUpdatingStatus}
                          disabled={isActionDisabled}
                          onView={setViewingRequest}
                          onEdit={setEditingRequest}
                          onDelete={setDeletingRequest}
                          onStatusChange={handleStatusChange}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
              <div
                className={cn(
                  'hidden overflow-x-auto transition-opacity md:block',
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
                            <BloodGroupChip value={request.bloodGroup} locale={locale} />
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
                                {getLocationDisplayName(request.upazila, request.district, locale)}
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
                              {formatDate(request.donationDate, locale)}
                            </span>
                          </TableCell>

                          <TableCell className='align-top'>
                            <span className='text-xs text-muted-foreground tabular-nums'>
                              {formatClockTime(request.donationTime, locale)}
                            </span>
                          </TableCell>

                          <TableCell className='align-top'>
                            <RequestStatusBadge
                              status={API_TO_DISPLAY_STATUS[request.status]}
                            />
                          </TableCell>

                          <TableCell className='pr-0 align-top'>
                            <div className='flex justify-end'>
                              <DonationRequestActions
                                request={request}
                                isUpdatingStatus={isUpdatingStatus}
                                disabled={isActionDisabled}
                                onView={setViewingRequest}
                                onEdit={setEditingRequest}
                                onDelete={setDeletingRequest}
                                onStatusChange={handleStatusChange}
                              />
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
                    {tQueue(pagination.total === 1 ? 'showingOne' : 'showingOther', {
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
              {tQueue('dialogs.deleteTitle')}
            </DialogTitle>
            <DialogDescription>
              {tQueue('dialogs.deleteDescription', {
                name: deletingRequest?.recipientName ?? '',
              })}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type='button'
              variant='outline'
              disabled={isDeleting}
              onClick={() => setDeletingRequest(null)}
            >
              {tQueue('dialogs.keepRequest')}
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
                  {tQueue('dialogs.deleting')}
                </>
              ) : (
                <>
                  <Trash2 className='size-3.5' aria-hidden='true' />
                  {tQueue('dialogs.deleteRequest')}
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
    <RoleGuard allowedRoles={['donor']}>
      <MyDonationRequestsContent />
    </RoleGuard>
  )
}
