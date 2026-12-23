'use client'

import { useEffect, useState, type ReactNode } from 'react'
import Link from 'next/link'
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  HeartHandshake,
  LoaderCircle,
  Lock,
  MapPin,
  RefreshCw,
  UserRound,
} from 'lucide-react'
import { toast } from 'sonner'

import {
  BloodGroupChip,
  BloodGroupLabel,
} from '@/components/shared/blood-group-label'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { authClient } from '@/lib/auth-client'
import { cn } from '@/lib/utils'
import { HomepageMotion } from '@/components/home/homepage-motion'
import { RequestStatusBadge } from '@/features/dashboards/components/dashboard-shared'
import { getOwnProfile } from '@/features/dashboards/services/profile'
import type { DashboardRole } from '@/types/user'
import {
  confirmDonationInterest,
  DonationRequestApiError,
  getDonationRequest,
} from '@/features/donations/services/donations'
import { API_TO_DISPLAY_STATUS } from '@/features/donations/types'
import type { DonationRequestRecord } from '@/types/donation'

function DetailItem({
  label,
  children,
  className,
}: {
  label: string
  children: ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        'min-w-0 rounded-xl border border-border/70 bg-background/70 p-4 sm:p-5',
        className
      )}
    >
      <p className='text-xs font-semibold text-muted-foreground'>{label}</p>
      <div className='mt-2 break-words text-sm leading-relaxed text-foreground'>
        {children}
      </div>
    </div>
  )
}

export function DonationRequestDetails({ donationId }: { donationId: string }) {
  const { data: session, isPending: isSessionPending } = authClient.useSession()
  const sessionUser = session?.user
  const userId = sessionUser?.id

  const [request, setRequest] = useState<DonationRequestRecord | null>(null)
  const [profileRole, setProfileRole] = useState<DashboardRole | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [isDonateDialogOpen, setIsDonateDialogOpen] = useState(false)
  const [isConfirmingDonation, setIsConfirmingDonation] = useState(false)

  useEffect(() => {
    if (isSessionPending || !userId || !donationId) return

    const controller = new AbortController()
    let isActive = true

    Promise.all([
      getDonationRequest(donationId, controller.signal),
      getOwnProfile(controller.signal)
        .then((profile) => {
          const role = profile?.role
          return role === 'donor' || role === 'volunteer' || role === 'admin'
            ? role
            : null
        })
        .catch((profileError: unknown) => {
          if (
            profileError instanceof DOMException &&
            profileError.name === 'AbortError'
          ) {
            throw profileError
          }
          return null
        }),
    ])
      .then(([requestResult, roleResult]) => {
        if (!isActive) return
        setRequest(requestResult)
        setProfileRole(roleResult)
      })
      .catch((requestError: unknown) => {
        if (
          !isActive ||
          (requestError instanceof DOMException &&
            requestError.name === 'AbortError')
        ) {
          return
        }

        setRequest(null)
        setError(
          requestError instanceof DonationRequestApiError
            ? requestError.message
            : 'The donation request could not be loaded. Please try again.'
        )
      })
      .finally(() => {
        if (isActive) setIsLoading(false)
      })

    return () => {
      isActive = false
      controller.abort()
    }
  }, [donationId, isSessionPending, reloadKey, userId])

  function reloadDetails() {
    setIsLoading(true)
    setError(null)
    setReloadKey((key) => key + 1)
  }

  async function handleConfirmDonation() {
    if (!request) return

    setIsConfirmingDonation(true)

    try {
      const updated = await confirmDonationInterest(request.id)
      setRequest(updated)
      setIsDonateDialogOpen(false)
      toast.success(
        'Your donation interest has been confirmed. The request is now inprogress.'
      )
    } catch (requestError) {
      toast.error(
        requestError instanceof DonationRequestApiError
          ? requestError.message
          : 'Your donation interest could not be confirmed. Please try again.'
      )
    } finally {
      setIsConfirmingDonation(false)
    }
  }

  if (isSessionPending) {
    return (
      <div className='mx-auto w-full max-w-4xl px-4 py-10 sm:px-6 lg:px-8'>
        <div
          role='status'
          aria-live='polite'
          className='flex min-h-[40vh] items-center justify-center'
        >
          <div className='flex items-center gap-3 text-sm text-muted-foreground'>
            <LoaderCircle
              className='size-5 animate-spin text-primary'
              aria-hidden='true'
            />
            <span>Loading request details…</span>
          </div>
        </div>
      </div>
    )
  }

  if (!userId) {
    return (
      <div className='mx-auto flex min-h-[60vh] w-full max-w-4xl items-center px-4 py-10 sm:px-6 lg:px-8'>
        <Card className='mx-auto w-full max-w-lg border-border/80 bg-card shadow-none'>
          <CardContent className='flex flex-col items-center py-10 text-center'>
            <span
              className='flex size-12 items-center justify-center rounded-full bg-accent text-accent-foreground'
              aria-hidden='true'
            >
              <Lock className='size-5' strokeWidth={1.75} />
            </span>
            <h1 className='mt-4 font-heading text-xl font-semibold text-foreground'>
              Login Required
            </h1>
            <p className='mt-2 max-w-[44ch] text-body-sm text-muted-foreground'>
              You must be logged in to view donation request details and confirm
              a donation.
            </p>
            <div className='mt-6 flex flex-wrap justify-center gap-2'>
              <Link
                href='/login'
                className={cn(
                  buttonVariants({ variant: 'default', size: 'default' }),
                  'gap-2'
                )}
              >
                Login to View Details
              </Link>
              <Link
                href='/donation-requests'
                className={cn(
                  buttonVariants({ variant: 'outline', size: 'default' }),
                  'gap-2'
                )}
              >
                <ArrowLeft className='size-4' aria-hidden='true' />
                Back to Requests
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (isLoading && donationId) {
    return (
      <div className='mx-auto w-full max-w-4xl px-4 py-10 sm:px-6 lg:px-8'>
        <div
          role='status'
          aria-live='polite'
          aria-label='Loading donation request details'
          className='space-y-5'
        >
          <Skeleton className='h-4 w-36' />
          <div className='rounded-xl border border-border/80 bg-card p-6'>
            <div className='space-y-4'>
              <Skeleton className='h-7 w-2/3' />
              <Skeleton className='h-4 w-1/3' />
              <div className='grid gap-4 pt-4 sm:grid-cols-2'>
                <Skeleton className='h-12 w-full' />
                <Skeleton className='h-12 w-full' />
                <Skeleton className='h-12 w-full' />
                <Skeleton className='h-12 w-full' />
              </div>
              <Skeleton className='h-20 w-full' />
            </div>
          </div>
        </div>
      </div>
    )
  }

  const requestError = !donationId ? 'Donation request not found.' : error

  if (requestError || !request) {
    return (
      <div className='mx-auto w-full max-w-4xl px-4 py-10 sm:px-6 lg:px-8'>
        <Link
          href='/donation-requests'
          className='mb-5 inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground'
        >
          <ArrowLeft className='size-4' aria-hidden='true' />
          Back to Requests
        </Link>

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
          <h1 className='mt-4 font-heading text-base font-semibold text-foreground'>
            Could not load donation request
          </h1>
          <p className='mt-1.5 max-w-[44ch] text-body-sm text-muted-foreground'>
            {requestError ?? 'The donation request could not be loaded.'}
          </p>
          {donationId && (
            <Button
              type='button'
              variant='outline'
              size='sm'
              onClick={reloadDetails}
              className='mt-5 gap-2'
            >
              <RefreshCw className='size-3.5' aria-hidden='true' />
              Try Again
            </Button>
          )}
        </div>
      </div>
    )
  }

  const isOwnRequest = Boolean(
    sessionUser?.email &&
    request.requesterEmail &&
    sessionUser.email.toLowerCase() === request.requesterEmail.toLowerCase()
  )
  const canDonate =
    profileRole === 'donor' && request.status === 'pending' && !isOwnRequest

  return (
    <HomepageMotion>
      <main className='mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8'>
        <Link
          href='/donation-requests'
          className='home-reveal home-hover-button mb-5 inline-flex items-center gap-2 rounded-md text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
        >
          <ArrowLeft className='size-4' aria-hidden='true' />
          Back to Requests
        </Link>

        <section className='home-reveal overflow-hidden rounded-2xl border border-border/80 bg-card shadow-sm'>
          <div className='relative overflow-hidden border-b border-border/70 bg-gradient-to-br from-primary/10 via-card to-card px-5 py-7 sm:px-8 sm:py-9'>
            <div className='relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between'>
              <div className='max-w-2xl'>
                <p className='mb-2 text-sm font-semibold text-primary'>
                  Donation request
                </p>
                <h1 className='font-heading text-2xl font-semibold tracking-tight text-foreground sm:text-3xl'>
                  Help {request.recipientName}
                </h1>
                <p className='mt-2 text-sm leading-relaxed text-muted-foreground'>
                  Review the request details and confirm your interest in
                  donating blood.
                </p>
              </div>
              <div className='flex flex-wrap items-center gap-2'>
                <BloodGroupChip
                  value={request.bloodGroup}
                  className='px-3 py-1.5 text-base'
                />
                <RequestStatusBadge
                  status={API_TO_DISPLAY_STATUS[request.status]}
                />
              </div>
            </div>
          </div>

          <CardContent className='p-5 sm:p-7 lg:p-8'>
            <div className='grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(260px,0.85fr)]'>
              <section
                className='home-reveal'
                aria-labelledby='request-information-heading'
              >
                <h2
                  id='request-information-heading'
                  className='font-heading text-lg font-semibold text-foreground'
                >
                  Request information
                </h2>
                <p className='mt-1 text-sm text-muted-foreground'>
                  The details you need to plan your donation.
                </p>
                <div className='mt-4 grid gap-3 sm:grid-cols-2'>
                  <DetailItem label='Recipient name'>
                    <p className='font-medium'>{request.recipientName}</p>
                  </DetailItem>
                  <DetailItem label='Hospital name'>
                    <p>{request.hospitalName}</p>
                  </DetailItem>
                  <DetailItem label='Donation date'>
                    <p className='inline-flex items-center gap-2 font-semibold tabular-nums'>
                      <Calendar
                        className='size-4 text-primary'
                        aria-hidden='true'
                      />
                      {request.donationDate}
                    </p>
                  </DetailItem>
                  <DetailItem label='Donation time'>
                    <p className='inline-flex items-center gap-2 font-semibold tabular-nums'>
                      <Clock
                        className='size-4 text-primary'
                        aria-hidden='true'
                      />
                      {request.donationTime}
                    </p>
                  </DetailItem>
                  <DetailItem label='Location' className='sm:col-span-2'>
                    <p className='inline-flex items-start gap-2'>
                      <MapPin
                        className='mt-0.5 size-4 shrink-0 text-primary'
                        aria-hidden='true'
                      />
                      <span>
                        {request.upazila}, {request.district}
                      </span>
                    </p>
                  </DetailItem>
                  <DetailItem label='Full address' className='sm:col-span-2'>
                    <p>{request.fullAddress}</p>
                  </DetailItem>
                  <DetailItem label='Requester'>
                    <p>{request.requesterName}</p>
                  </DetailItem>
                  {request.donorName && (
                    <DetailItem label='Confirmed donor'>
                      <p className='inline-flex items-center gap-2 font-medium'>
                        <CheckCircle2
                          className='size-4 text-status-done-fg'
                          aria-hidden='true'
                        />
                        {request.donorName}
                      </p>
                    </DetailItem>
                  )}
                </div>
                <DetailItem label='Request message' className='mt-3'>
                  <p className='whitespace-pre-line'>
                    {request.requestMessage}
                  </p>
                </DetailItem>
              </section>

              <aside
                className='home-reveal flex flex-col rounded-xl border border-border/80 bg-muted/25 p-5 sm:p-6'
                aria-label='Donation action'
              >
                <div className='flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary'>
                  <HeartHandshake className='size-5' aria-hidden='true' />
                </div>
                <h2 className='mt-4 font-heading text-lg font-semibold text-foreground'>
                  Donation summary
                </h2>
                <div className='mt-4 space-y-3 border-t border-border/70 pt-4 text-sm'>
                  <div className='flex items-center justify-between gap-3'>
                    <span className='text-muted-foreground'>Blood group</span>
                    <BloodGroupLabel value={request.bloodGroup} />
                  </div>
                  <div className='flex items-center justify-between gap-3'>
                    <span className='text-muted-foreground'>Status</span>
                    <RequestStatusBadge
                      status={API_TO_DISPLAY_STATUS[request.status]}
                    />
                  </div>
                  <div className='flex items-start gap-2 text-muted-foreground'>
                    <MapPin
                      className='mt-0.5 size-4 shrink-0 text-primary'
                      aria-hidden='true'
                    />
                    <span>
                      {request.upazila}, {request.district}
                    </span>
                  </div>
                </div>

                {request.status === 'inprogress' && request.donorName && (
                  <div className='mt-4 flex items-start gap-2 rounded-lg border border-status-inprogress-border bg-status-inprogress-bg p-3 text-xs leading-relaxed text-status-inprogress-fg'>
                    <UserRound
                      className='mt-0.5 size-4 shrink-0'
                      aria-hidden='true'
                    />
                    <p>
                      A donor has confirmed this request. The requester can mark
                      it as Done or Cancel from their donation requests.
                    </p>
                  </div>
                )}

                {canDonate ? (
                  <div className='mt-5 border-t border-border/70 pt-5'>
                    <p className='text-sm leading-relaxed text-muted-foreground'>
                      Ready to help? Review your donor details and confirm your
                      interest.
                    </p>
                    <Button
                      type='button'
                      size='lg'
                      className='home-hover-button mt-4 w-full gap-2'
                      onClick={() => setIsDonateDialogOpen(true)}
                    >
                      <HeartHandshake className='size-4' aria-hidden='true' />
                      Donate
                    </Button>
                  </div>
                ) : (
                  <p className='mt-auto pt-5 text-xs leading-relaxed text-muted-foreground'>
                    Donation availability depends on the request status and your
                    account role.
                  </p>
                )}
              </aside>
            </div>
          </CardContent>
        </section>

        <Dialog
          open={isDonateDialogOpen}
          onOpenChange={(open) => {
            if (!open && isConfirmingDonation) return
            setIsDonateDialogOpen(open)
          }}
        >
          <DialogContent
            showCloseButton={false}
            className='max-h-[90vh] overflow-y-auto sm:max-w-lg'
          >
            <DialogHeader>
              <DialogTitle className='font-heading text-lg font-semibold'>
                Confirm Donation
              </DialogTitle>
              <DialogDescription>
                Review your donor information and the request summary before
                confirming.
              </DialogDescription>
            </DialogHeader>

            <div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
              <div className='space-y-2'>
                <Label htmlFor='donate-donor-name'>Donor Name</Label>
                <Input
                  id='donate-donor-name'
                  value={sessionUser?.name ?? ''}
                  readOnly
                  className='bg-muted/50'
                />
              </div>

              <div className='space-y-2'>
                <Label htmlFor='donate-donor-email'>Donor Email</Label>
                <Input
                  id='donate-donor-email'
                  type='email'
                  value={sessionUser?.email ?? ''}
                  readOnly
                  className='bg-muted/50'
                />
              </div>
            </div>

            <div className='space-y-2 rounded-lg border border-border/80 bg-muted/30 p-4 text-sm'>
              <p className='font-heading text-sm font-semibold text-foreground'>
                Request Summary
              </p>
              <p className='text-muted-foreground'>
                <span className='font-medium text-foreground'>
                  {request.recipientName}
                </span>{' '}
                • <BloodGroupLabel value={request.bloodGroup} /> •{' '}
                {request.upazila}, {request.district}
              </p>
              <p className='text-muted-foreground'>{request.hospitalName}</p>
              <p className='text-xs text-muted-foreground tabular-nums'>
                {request.donationDate} at {request.donationTime}
              </p>
            </div>

            <DialogFooter>
              <Button
                type='button'
                variant='outline'
                disabled={isConfirmingDonation}
                onClick={() => setIsDonateDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type='button'
                className='gap-2'
                disabled={isConfirmingDonation}
                aria-busy={isConfirmingDonation}
                onClick={handleConfirmDonation}
              >
                {isConfirmingDonation ? (
                  <>
                    <LoaderCircle
                      className='size-4 animate-spin'
                      aria-hidden='true'
                    />
                    Confirming...
                  </>
                ) : (
                  <>
                    <HeartHandshake className='size-4' aria-hidden='true' />
                    Confirm Donation
                  </>
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </main>
    </HomepageMotion>
  )
}
