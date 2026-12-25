'use client'

import { useEffect, useState } from 'react'
import { Link } from '@/i18n/navigation'
import {
  AlertCircle,
  ArrowRight,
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
import { API_TO_DISPLAY_STATUS } from '@/features/donations/types'
import type { DonationRequestRecord } from '@/types/donation'

const LATEST_REQUESTS_LIMIT = 50
const LATEST_REQUESTS_COUNT = 3

interface StatusUpdateState {
  id: string
  status: 'done' | 'canceled'
}

export function DonorDashboardHome() {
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
            : 'Your donation requests could not be loaded. Please try again.'
        )
      })
      .finally(() => {
        if (isActive) setIsLoading(false)
      })

    return () => {
      isActive = false
      controller.abort()
    }
  }, [reloadKey])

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
          ? 'Donation request marked as done.'
          : 'Donation request canceled.'
      )
      reloadRequests()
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
      reloadRequests()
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
        userName={user?.name ?? 'Donor'}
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
              Create Donation Request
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
                  Give Fund
                </Button>
              }
            />
          </div>
        }
      />

      {/* Donor Statistics Row */}
      <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4'>
        <StatCard
          title='My Requests'
          value={totalRequests}
          description='Total blood requests created'
          icon={ClipboardList}
          tone='primary'
        />
        <StatCard
          title='Pending'
          value={pendingCount}
          description='Awaiting donor match'
          icon={Clock}
          tone='amber'
        />
        <StatCard
          title='inprogress'
          value={inprogressCount}
          description='Donor confirmed & active'
          icon={RefreshCw}
          tone='secondary'
        />
        <StatCard
          title='Completed'
          value={doneCount}
          description='Successfully fulfilled'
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
                Latest Donation Requests
              </CardTitle>
              <CardDescription>
                Your three most recent blood donation requests.
              </CardDescription>
            </div>
            <Link
              href='/dashboard/my-donation-requests'
              className={cn(
                buttonVariants({ variant: 'ghost', size: 'sm' }),
                'gap-1.5 text-primary hover:text-primary'
              )}
            >
              <span>View all</span>
              <ArrowRight className='size-3.5' aria-hidden='true' />
            </Link>
          </CardHeader>

          <CardContent className='pt-5' aria-busy={isLoading}>
            {isLoading && requests.length === 0 ? (
              <div
                role='status'
                aria-live='polite'
                aria-label='Loading your latest donation requests'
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
                  Could not load your donation requests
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
                  Try Again
                </Button>
              </div>
            ) : latestThree.length === 0 ? (
              <EmptyState
                icon={Droplet}
                title='No donation requests yet'
                description='When you create a blood donation request, your latest three requests and their live statuses will appear here.'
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
              <div
                className={cn(
                  'transition-opacity',
                  isLoading && 'opacity-60'
                )}
              >
                <Table className='table-fixed'>
                  <TableHeader>
                    <TableRow className='hover:bg-transparent'>
                      <TableHead className='w-[23%] whitespace-normal px-1.5 sm:w-[17%]'>Request</TableHead>
                      <TableHead className='w-[17%] whitespace-normal px-1.5 sm:w-[14%]'>Blood Group</TableHead>
                      <TableHead className='hidden whitespace-normal px-1.5 sm:table-cell sm:w-[23%]'>Location</TableHead>
                      <TableHead className='w-[20%] whitespace-normal px-1.5 sm:w-[18%]'>Date &amp; time</TableHead>
                      <TableHead className='w-[24%] whitespace-normal px-1.5 sm:w-[18%]'>Status</TableHead>
                      <TableHead className='w-9 px-1.5 text-right'>Actions</TableHead>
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
                            <BloodGroupChip value={req.bloodGroup} />
                          </TableCell>
                          <TableCell className='hidden whitespace-normal px-1.5 align-top sm:table-cell'>
                            <div className='break-words text-xs font-medium text-foreground'>
                              {req.hospitalName}
                            </div>
                            <div className='mt-1 flex items-start gap-1 break-words text-xs text-muted-foreground'>
                              <MapPin className='mt-0.5 size-3.5 shrink-0' aria-hidden='true' />
                              <span>{req.upazila}, {req.district}</span>
                            </div>
                          </TableCell>
                          <TableCell className='whitespace-normal px-1.5 align-top'>
                            <div className='break-words text-xs text-muted-foreground tabular-nums'>
                              {req.donationDate}
                            </div>
                            <div className='mt-1 break-words text-xs text-muted-foreground tabular-nums'>
                              {req.donationTime}
                            </div>
                          </TableCell>
                          <TableCell className='px-1.5 align-top'>
                            <RequestStatusBadge status={API_TO_DISPLAY_STATUS[req.status]} />
                          </TableCell>
                          <TableCell className='px-1.5 align-top'>
                            <DropdownMenu>
                              <DropdownMenuTrigger
                                render={
                                  <Button
                                    type='button'
                                    variant='ghost'
                                    size='icon-sm'
                                    className='text-muted-foreground hover:text-foreground'
                                    aria-label={`Open actions for ${req.recipientName}`}
                                    disabled={isActionDisabled}
                                  />
                                }
                              >
                                {isUpdatingThisRequest ? (
                                  <LoaderCircle className='size-4 animate-spin' aria-hidden='true' />
                                ) : (
                                  <MoreHorizontal className='size-4' aria-hidden='true' />
                                )}
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align='end' className='w-40'>
                                <DropdownMenuItem onClick={() => setViewingRequest(req)}>
                                  <Eye aria-hidden='true' />
                                  View
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => setEditingRequest(req)}>
                                  <Pencil aria-hidden='true' />
                                  Edit
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  variant='destructive'
                                  onClick={() => setDeletingRequest(req)}
                                >
                                  <Trash2 aria-hidden='true' />
                                  Delete
                                </DropdownMenuItem>
                                {req.status === 'inprogress' && (
                                  <>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem onClick={() => handleStatusChange(req, 'done')}>
                                      <CheckCircle2 aria-hidden='true' />
                                      Done
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => handleStatusChange(req, 'canceled')}>
                                      <XCircle aria-hidden='true' />
                                      Cancel
                                    </DropdownMenuItem>
                                  </>
                                )}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              </div>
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
                  <LoaderCircle className='size-3.5 animate-spin' aria-hidden='true' />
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

function DonorProfileCard({
  user,
  profile,
}: {
  user: DashboardUser | null
  profile: DashboardProfile
}) {
  const location = [profile.upazila, profile.district]
    .filter(Boolean)
    .join(', ')

  return (
    <Card className='border-border/80 bg-card shadow-none lg:col-span-4'>
      <CardHeader className='border-b border-border/60 pb-4'>
        <CardTitle className='font-heading text-lg font-semibold'>
          Donor Profile
        </CardTitle>
        <CardDescription>
          Your registered blood group and location details.
        </CardDescription>
      </CardHeader>

      <CardContent className='flex flex-col justify-between gap-5 pt-5'>
        <dl className='space-y-3.5 text-sm'>
          <div className='flex items-center justify-between gap-2'>
            <dt className='text-muted-foreground'>Name</dt>
            <dd className='truncate font-medium text-foreground'>
              {user?.name ?? 'Not signed in'}
            </dd>
          </div>
          <div className='flex items-center justify-between gap-2'>
            <dt className='text-muted-foreground'>Blood Group</dt>
            <dd className='font-heading font-semibold text-primary'>
              <BloodGroupLabel value={profile.bloodGroup} />
            </dd>
          </div>
          <div className='flex items-center justify-between gap-2'>
            <dt className='text-muted-foreground'>Location</dt>
            <dd className='truncate font-medium text-foreground'>
              {location || 'Not set'}
            </dd>
          </div>
          <div className='flex items-center justify-between gap-2'>
            <dt className='text-muted-foreground'>Account Status</dt>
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
            Manage Profile
          </Link>
        </div>
      </CardContent>
    </Card>
  )
}
