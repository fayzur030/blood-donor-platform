'use client'

import { useEffect, useState } from 'react'
import { Link } from '@/i18n/navigation'
import { useLocale, useTranslations } from 'next-intl'
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Clock,
  Droplet,
  Eye,
  LoaderCircle,
  MapPin,
  MoreHorizontal,
  Pencil,
  PlusCircle,
  RefreshCw,
  Trash2,
  UserCircle,
  Wallet,
  XCircle,
} from 'lucide-react'
import { toast } from 'sonner'

import { BloodGroupChip, BloodGroupLabel } from '@/components/shared/blood-group-label'
import { Button, buttonVariants } from '@/components/ui/button'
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { FundingCheckoutDialog } from '@/features/funding/components/funding-checkout-dialog'
import { EditDonationRequestDialog } from '@/features/donations/components/edit-donation-request-dialog'
import { ViewDonationRequestDialog } from '@/features/donations/components/view-donation-request-dialog'
import { cn } from '@/lib/utils'
import type { DashboardProfile, DashboardUser } from '@/types/user'
import { useDashboard } from '../dashboard-context'
import {
  AccountStatusBadge,
  EmptyState,
  RequestStatusBadge,
  StatCard,
} from '../dashboard-shared'
import { DashboardWelcome } from '../dashboard-welcome'
import {
  DonationRequestApiError,
  deleteDonationRequest,
  getMyDonationRequests,
  updateDonationRequestStatus,
} from '@/features/donations/services/donations'
import { getLocationDisplayName } from '@/features/auth/data/bangladesh-locations-bn'
import { formatClockTime, formatDate, formatNumber } from '@/i18n/format'
import { resolveAppLocale } from '@/i18n/locales'
import { API_TO_DISPLAY_STATUS } from '@/features/donations/types'
import type { DonationRequestRecord } from '@/types/donation'

const LATEST_REQUESTS_LIMIT = 50
const LATEST_REQUESTS_COUNT = 3

interface StatusUpdateState {
  id: string
  status: 'done' | 'canceled'
}

function LatestRequestActions({
  request,
  isUpdatingThisRequest,
  disabled,
  onView,
  onEdit,
  onDelete,
  onStatusChange,
}: {
  request: DonationRequestRecord
  isUpdatingThisRequest: boolean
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
        {isUpdatingThisRequest ? (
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

export function DonorDashboardHome() {
  const t = useTranslations('Dashboard.donor')
  const tDash = useTranslations('Dashboard')
  const tCommon = useTranslations('Dashboard.common')
  const tQueue = useTranslations('RequestWorkQueue')
  const locale = resolveAppLocale(useLocale())
  const { user, profile } = useDashboard()
  const [requests, setRequests] = useState<DonationRequestRecord[]>([])
  const [totalRequests, setTotalRequests] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [updatingStatus, setUpdatingStatus] =
    useState<StatusUpdateState | null>(null)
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

    getMyDonationRequests(
      { page: 1, limit: LATEST_REQUESTS_LIMIT },
      controller.signal
    )
      .then((result) => {
        if (!isActive) return

        setRequests(result.requests)
        setTotalRequests(result.pagination.total)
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
            : t('loadError')
        )
      })
      .finally(() => {
        if (isActive) setIsLoading(false)
      })

    return () => {
      isActive = false
      controller.abort()
    }
  }, [reloadKey, t])

  function reloadRequests() {
    setIsLoading(true)
    setError(null)
    setReloadKey((key) => key + 1)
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
      reloadRequests()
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
      reloadRequests()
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

  const latestThree = requests.slice(0, LATEST_REQUESTS_COUNT)
  const pendingCount = requests.filter((r) => r.status === 'pending').length
  const inprogressCount = requests.filter(
    (r) => r.status === 'inprogress'
  ).length
  const doneCount = requests.filter((r) => r.status === 'done').length
  const isUpdating = Boolean(updatingStatus)
  const isActionDisabled =
    isLoading || isUpdating || isDeleting || Boolean(editingRequest)

  return (
    <div className='space-y-6'>
      <DashboardWelcome
        userName={user?.name ?? tDash('roles.donor')}
        role='donor'
        profile={profile}
        action={
          <div className='flex flex-wrap gap-3'>
            <Link
              href='/dashboard/create-donation-request'
              className={cn(
                buttonVariants({ variant: 'default', size: 'lg' }),
                'h-11 gap-2 rounded-lg px-5 font-medium'
              )}
            >
              <PlusCircle className='size-4' aria-hidden='true' />
              {tDash('createNormalRequest')}
            </Link>
            <FundingCheckoutDialog
              trigger={
                <Button
                  className={cn(
                    buttonVariants({ variant: 'default', size: 'lg' }),
                    'h-11 gap-2 rounded-lg px-5 font-medium'
                  )}
                >
                  <Wallet className='size-4' aria-hidden='true' />
                  {tCommon('giveFund')}
                </Button>
              }
            />
          </div>
        }
      />

      {/* Donor Statistics Row */}
      <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4'>
        <StatCard
          title={t('statMyRequests')}
          value={formatNumber(totalRequests, locale)}
          description={t('statMyRequestsDescription')}
          icon={ClipboardList}
          tone='primary'
        />
        <StatCard
          title={t('statPending')}
          value={formatNumber(pendingCount, locale)}
          description={t('statPendingDescription')}
          icon={Clock}
          tone='amber'
        />
        <StatCard
          title={t('statInprogress')}
          value={formatNumber(inprogressCount, locale)}
          description={t('statInprogressDescription')}
          icon={RefreshCw}
          tone='secondary'
        />
        <StatCard
          title={t('statCompleted')}
          value={formatNumber(doneCount, locale)}
          description={t('statCompletedDescription')}
          icon={CheckCircle2}
          tone='neutral'
        />
      </div>

      {/* Main Content: Latest 3 Requests + Donor Profile Summary */}
      <div className='grid grid-cols-1 gap-6 lg:grid-cols-12'>
        <Card className='border-border/80 bg-card shadow-none lg:col-span-8'>
          <CardHeader className='flex flex-row items-center justify-between gap-4 border-b border-border/60 pb-4'>
            <div>
              <CardTitle className='font-heading text-lg font-semibold'>
                {t('latestTitle')}
              </CardTitle>
              <CardDescription>
                {t('latestDescription')}
              </CardDescription>
            </div>
            <Link
              href='/dashboard/my-donation-requests'
              className={cn(
                buttonVariants({ variant: 'ghost', size: 'sm' }),
                'gap-1.5 text-primary hover:text-primary'
              )}
            >
              <span>{tCommon('viewAll')}</span>
              <ArrowRight className='size-3.5' aria-hidden='true' />
            </Link>
          </CardHeader>

          <CardContent className='pt-5' aria-busy={isLoading}>
            {isLoading && requests.length === 0 ? (
              <div
                role='status'
                aria-live='polite'
                aria-label={t('loadingLatest')}
                className='space-y-3'
              >
                {[0, 1, 2].map((item) => (
                  <div
                    key={item}
                    className='rounded-xl border border-border/80 bg-background/60 p-4'
                  >
                    <div className='space-y-2.5'>
                      <Skeleton className='h-5 w-40' />
                      <Skeleton className='h-3.5 w-56' />
                    </div>
                  </div>
                ))}
              </div>
            ) : error ? (
              <div
                role='alert'
                className='flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/25 px-6 py-8 text-center'
              >
                <span
                  className='flex size-11 items-center justify-center rounded-full bg-destructive/10 text-destructive'
                  aria-hidden='true'
                >
                  <AlertCircle className='size-5' strokeWidth={1.75} />
                </span>
                <h3 className='mt-3 font-heading text-base font-semibold text-foreground'>
                  {t('errorTitle')}
                </h3>
                <p className='mt-1.5 max-w-[44ch] text-body-sm text-muted-foreground'>
                  {error}
                </p>
                <Button
                  type='button'
                  variant='outline'
                  size='sm'
                  onClick={reloadRequests}
                  className='mt-4 gap-2'
                >
                  <RefreshCw className='size-3.5' aria-hidden='true' />
                  {tCommon('tryAgain')}
                </Button>
              </div>
            ) : latestThree.length === 0 ? (
              <EmptyState
                icon={Droplet}
                title={t('emptyTitle')}
                description={t('emptyDescription')}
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
                    isLoading && 'opacity-60'
                  )}
                >
                  {latestThree.map((req) => {
                    const isUpdatingThisRequest =
                      updatingStatus?.id === req.id

                    return (
                      <div
                        key={req.id}
                        className='rounded-xl border border-border/80 bg-background/60 p-4'
                      >
                        <div className='flex items-start justify-between gap-3'>
                          <div className='min-w-0'>
                            <p className='break-words font-heading text-base font-semibold text-foreground'>
                              {req.recipientName}
                            </p>
                            <p className='mt-0.5 break-words text-xs text-muted-foreground'>
                              {req.hospitalName}
                            </p>
                          </div>
                          <RequestStatusBadge
                            status={API_TO_DISPLAY_STATUS[req.status]}
                          />
                        </div>

                        <dl className='mt-3 grid grid-cols-1 gap-3 text-xs sm:grid-cols-2'>
                          <div>
                            <dt className='text-muted-foreground'>
                              {t('colBloodGroup')}
                            </dt>
                            <dd className='mt-1'>
                              <BloodGroupChip
                                value={req.bloodGroup}
                                locale={locale}
                              />
                            </dd>
                          </div>
                          <div>
                            <dt className='text-muted-foreground'>
                              {t('colDateTime')}
                            </dt>
                            <dd className='mt-1 inline-flex items-center gap-1 text-foreground tabular-nums'>
                              <Calendar
                                className='size-3.5 shrink-0 text-muted-foreground'
                                aria-hidden='true'
                              />
                              {tQueue('dateAtTime', {
                                date: formatDate(req.donationDate, locale),
                                time: formatClockTime(
                                  req.donationTime,
                                  locale
                                ),
                              })}
                            </dd>
                          </div>
                          <div className='sm:col-span-2'>
                            <dt className='text-muted-foreground'>
                              {t('colLocation')}
                            </dt>
                            <dd className='mt-1 inline-flex items-start gap-1 text-foreground'>
                              <MapPin
                                className='mt-0.5 size-3.5 shrink-0 text-muted-foreground'
                                aria-hidden='true'
                              />
                              <span>
                                {getLocationDisplayName(
                                  req.upazila,
                                  req.district,
                                  locale
                                )}
                              </span>
                            </dd>
                          </div>
                        </dl>

                        <div className='mt-4 flex items-center justify-end gap-2 border-t border-border/60 pt-4'>
                          <LatestRequestActions
                            request={req}
                            isUpdatingThisRequest={isUpdatingThisRequest}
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
                    isLoading && 'opacity-60'
                  )}
                >
                <Table className='table-fixed'>
                  <TableHeader>
                    <TableRow className='hover:bg-transparent'>
                      <TableHead className='w-[23%] whitespace-normal px-1.5 sm:w-[17%]'>{t('colRequest')}</TableHead>
                      <TableHead className='w-[17%] whitespace-normal px-1.5 sm:w-[14%]'>{t('colBloodGroup')}</TableHead>
                      <TableHead className='hidden whitespace-normal px-1.5 sm:table-cell sm:w-[23%]'>{t('colLocation')}</TableHead>
                      <TableHead className='w-[20%] whitespace-normal px-1.5 sm:w-[18%]'>{t('colDateTime')}</TableHead>
                      <TableHead className='w-[24%] whitespace-normal px-1.5 sm:w-[18%]'>{t('colStatus')}</TableHead>
                      <TableHead className='w-9 px-1.5 text-right'>{t('colActions')}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {latestThree.map((req) => {
                      const isUpdatingThisRequest = updatingStatus?.id === req.id

                      return (
                        <TableRow key={req.id}>
                          <TableCell className='whitespace-normal px-1.5 align-top'>
                            <div className='flex min-w-0 flex-col items-start gap-1'>
                              <span className='max-w-full break-words font-heading text-sm font-semibold text-foreground'>
                                {req.recipientName}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell className='whitespace-normal px-1.5 align-top'>
                            <BloodGroupChip value={req.bloodGroup} locale={locale} />
                          </TableCell>
                          <TableCell className='hidden whitespace-normal px-1.5 align-top sm:table-cell'>
                            <div className='break-words text-xs font-medium text-foreground'>
                              {req.hospitalName}
                            </div>
                            <div className='mt-1 flex items-start gap-1 break-words text-xs text-muted-foreground'>
                              <MapPin className='mt-0.5 size-3.5 shrink-0' aria-hidden='true' />
                              <span>{getLocationDisplayName(req.upazila, req.district, locale)}</span>
                            </div>
                          </TableCell>
                          <TableCell className='whitespace-normal px-1.5 align-top'>
                            <div className='break-words text-xs text-muted-foreground tabular-nums'>
                              {formatDate(req.donationDate, locale)}
                            </div>
                            <div className='mt-1 break-words text-xs text-muted-foreground tabular-nums'>
                              {formatClockTime(req.donationTime, locale)}
                            </div>
                          </TableCell>
                          <TableCell className='px-1.5 align-top'>
                            <RequestStatusBadge status={API_TO_DISPLAY_STATUS[req.status]} />
                          </TableCell>
                          <TableCell className='px-1.5 align-top'>
                            <LatestRequestActions
                              request={req}
                              isUpdatingThisRequest={isUpdatingThisRequest}
                              disabled={isActionDisabled}
                              onView={setViewingRequest}
                              onEdit={setEditingRequest}
                              onDelete={setDeletingRequest}
                              onStatusChange={handleStatusChange}
                            />
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        <DonorProfileCard user={user} profile={profile} />
      </div>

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
          onUpdated={reloadRequests}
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
                  <LoaderCircle className='size-3.5 animate-spin' aria-hidden='true' />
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

function DonorProfileCard({
  user,
  profile,
}: {
  user: DashboardUser | null
  profile: DashboardProfile
}) {
  const t = useTranslations('Dashboard.donor')
  const tCommon = useTranslations('Dashboard.common')
  const locale = resolveAppLocale(useLocale())
  const location = getLocationDisplayName(
    profile.upazila,
    profile.district,
    locale
  )

  return (
    <Card className='border-border/80 bg-card shadow-none lg:col-span-4'>
      <CardHeader className='border-b border-border/60 pb-4'>
        <CardTitle className='font-heading text-lg font-semibold'>
          {t('profileCardTitle')}
        </CardTitle>
        <CardDescription>
          {t('profileCardDescription')}
        </CardDescription>
      </CardHeader>

      <CardContent className='flex flex-col justify-between gap-5 pt-5'>
        <dl className='space-y-3.5 text-sm'>
          <div className='flex items-center justify-between gap-2'>
            <dt className='text-muted-foreground'>{t('profileName')}</dt>
            <dd className='truncate font-medium text-foreground'>
              {user?.name ?? tCommon('notSignedIn')}
            </dd>
          </div>
          <div className='flex items-center justify-between gap-2'>
            <dt className='text-muted-foreground'>{t('profileBloodGroup')}</dt>
            <dd className='font-heading font-semibold text-primary'>
              <BloodGroupLabel value={profile.bloodGroup} locale={locale} />
            </dd>
          </div>
          <div className='flex items-center justify-between gap-2'>
            <dt className='text-muted-foreground'>{t('profileLocation')}</dt>
            <dd className='truncate font-medium text-foreground'>
              {location || tCommon('notSet')}
            </dd>
          </div>
          <div className='flex items-center justify-between gap-2'>
            <dt className='text-muted-foreground'>{t('profileAccountStatus')}</dt>
            <dd>
              <AccountStatusBadge status={profile.status} />
            </dd>
          </div>
        </dl>

        <div className='flex flex-col gap-2 pt-2'>
          <Link
            href='/dashboard/profile'
            className={cn(
              buttonVariants({ variant: 'outline', size: 'default' }),
              'w-full justify-center gap-2'
            )}
          >
            <UserCircle className='size-4' aria-hidden='true' />
            {t('manageProfile')}
          </Link>
        </div>
      </CardContent>
    </Card>
  )
}
