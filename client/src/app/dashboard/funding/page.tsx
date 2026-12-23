'use client'

import { Suspense, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  AlertCircle,
  Calendar,
  CreditCard,
  Info,
  LoaderCircle,
  RefreshCw,
  Wallet,
  XCircle,
} from 'lucide-react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'

import RoleGuard from '@/components/auth/RoleGuard'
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
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { FormFieldError } from '@/features/auth/components/form-field-error'
import { EmptyState } from '@/features/dashboards/components/dashboard-shared'
import {
  fundingAmountSchema,
  MIN_FUNDING_AMOUNT,
} from '@/features/funding/schemas/funding.schema'
import {
  FundingApiError,
  cancelFunding,
  createFundingCheckout,
  getMyFunding,
} from '@/features/funding/services/funding'
import {
  formatBdtAmount,
  formatFundingDate,
  FundingStatusBadge,
} from '@/features/funding/components/funding-presentation'
import type { FundingRecord } from '@/features/funding/types'
import { cn } from '@/lib/utils'
import type { Pagination } from '@/types/api'

const PAGE_LIMIT = 10

const fundingFormSchema = z.object({
  amount: fundingAmountSchema,
})

type FundingFormValues = z.infer<typeof fundingFormSchema>

function FundingHistoryTableHeader() {
  return (
    <TableHeader>
      <TableRow className='hover:bg-transparent'>
        <TableHead className='pl-0'>Date</TableHead>
        <TableHead>Amount</TableHead>
        <TableHead>Currency</TableHead>
        <TableHead>Status</TableHead>
        <TableHead className='pr-0 text-right'>Actions</TableHead>
      </TableRow>
    </TableHeader>
  )
}

function FundingContent() {
  const searchParams = useSearchParams()
  const checkoutStatus = searchParams.get('checkout')

  const [fundings, setFundings] = useState<FundingRecord[]>([])
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: PAGE_LIMIT,
    total: 0,
    totalPages: 1,
  })
  const [page, setPage] = useState(1)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [isRedirecting, setIsRedirecting] = useState(false)
  const [cancelingFunding, setCancelingFunding] =
    useState<FundingRecord | null>(null)
  const [isCanceling, setIsCanceling] = useState(false)

  const {
    register,
    handleSubmit,
    setError: setFormError,
    formState: { errors, isSubmitting },
  } = useForm<FundingFormValues>({
    resolver: zodResolver(fundingFormSchema),
    defaultValues: {
      amount: MIN_FUNDING_AMOUNT,
    },
  })

  useEffect(() => {
    const controller = new AbortController()
    let isActive = true

    getMyFunding({ page, limit: PAGE_LIMIT }, controller.signal)
      .then((result) => {
        if (!isActive) return

        setFundings(result.fundings)
        setPagination(result.pagination)

        if (page > result.pagination.totalPages) {
          setPage(result.pagination.totalPages)
        }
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
          requestError instanceof FundingApiError
            ? requestError.message
            : 'Your funding history could not be loaded. Please try again.'
        )
      })
      .finally(() => {
        if (isActive) setIsLoading(false)
      })

    return () => {
      isActive = false
      controller.abort()
    }
  }, [page, reloadKey, checkoutStatus])

  function reloadFundingHistory() {
    setIsLoading(true)
    setError(null)
    setReloadKey((key) => key + 1)
  }

  function handlePageChange(nextPage: number) {
    if (nextPage === page) return

    setIsLoading(true)
    setError(null)
    setPage(nextPage)
  }

  async function handleCancelConfirm() {
    if (!cancelingFunding || isCanceling) return

    setIsCanceling(true)

    try {
      const result = await cancelFunding(cancelingFunding.id)
      setCancelingFunding(null)

      switch (result.outcome) {
        case 'canceled':
          toast.success('Pending funding checkout canceled successfully.')
          break
        case 'already_completed':
          toast.info(
            'This payment has already completed and cannot be canceled. Your funding history has been updated.'
          )
          break
        case 'already_expired':
          toast.info(
            'This Checkout Session has already expired. Your funding history has been updated.'
          )
          break
        default:
          toast.info(
            'The cancellation status could not be confirmed. Your funding history has been updated.'
          )
      }

      reloadFundingHistory()
    } catch (requestError) {
      toast.error(
        requestError instanceof FundingApiError
          ? requestError.message
          : 'Funding payment could not be canceled. Please try again.'
      )
    } finally {
      setIsCanceling(false)
    }
  }

  const onSubmit = handleSubmit(async (values) => {
    try {
      const checkout = await createFundingCheckout({ amount: values.amount })
      setIsRedirecting(true)
      toast.success('Redirecting to Stripe Checkout...')
      window.location.assign(checkout.checkoutUrl)
    } catch (requestError) {
      if (requestError instanceof FundingApiError) {
        if (requestError.fieldErrors?.amount) {
          setFormError('amount', {
            type: 'server',
            message: requestError.fieldErrors.amount,
          })
        }
        toast.error(requestError.message)
        return
      }

      toast.error('Unable to start funding checkout. Please try again.')
    }
  })

  const returnNotice =
    checkoutStatus === 'success'
      ? {
          icon: Info,
          title: 'Payment verification in progress',
          description:
            'You have returned from Stripe Checkout. Your funding history will update after the payment is verified.',
          className: 'border-status-inprogress-border bg-status-inprogress-bg',
          iconClassName: 'text-status-inprogress-fg',
        }
      : checkoutStatus === 'canceled'
        ? {
            icon: XCircle,
            title: 'Checkout canceled',
            description:
              'You returned from Stripe Checkout without completing payment. Your current funding status is shown below.',
            className: 'border-status-canceled-border bg-status-canceled-bg',
            iconClassName: 'text-status-canceled-fg',
          }
        : null

  const NoticeIcon = returnNotice?.icon
  const isSubmittingForm = isSubmitting || isRedirecting
  const startItem =
    pagination.total === 0 ? 0 : (pagination.page - 1) * pagination.limit + 1
  const endItem = Math.min(
    pagination.page * pagination.limit,
    pagination.total
  )
  const isRefreshing = isLoading && fundings.length > 0

  return (
    <div className='space-y-6'>
      <div>
        <h1 className='font-heading text-2xl font-semibold tracking-tight text-foreground'>
          Funding
        </h1>
        <p className='mt-1 text-body-sm text-muted-foreground'>
          Support RoktoBondhu with a secure contribution through Stripe and
          track your funding history.
        </p>
      </div>

      {returnNotice && NoticeIcon && (
        <div
          role='status'
          className={cn(
            'flex items-start gap-3 rounded-xl border p-4',
            returnNotice.className
          )}
        >
          <span
            className={cn(
              'flex size-9 shrink-0 items-center justify-center rounded-full bg-background/60',
              returnNotice.iconClassName
            )}
            aria-hidden='true'
          >
            <NoticeIcon className='size-4' strokeWidth={1.75} />
          </span>
          <div>
            <h2 className='font-heading text-sm font-semibold text-foreground'>
              {returnNotice.title}
            </h2>
            <p className='mt-1 text-body-sm text-muted-foreground'>
              {returnNotice.description}
            </p>
          </div>
        </div>
      )}

      <Card className='border-border/80 bg-card shadow-none'>
        <CardHeader className='border-b border-border/60 pb-4'>
          <CardTitle className='font-heading text-lg font-semibold'>
            Give Fund
          </CardTitle>
          <CardDescription>
            Enter a BDT amount to continue to Stripe Hosted Checkout.
          </CardDescription>
        </CardHeader>

        <CardContent className='pt-6'>
          <form onSubmit={onSubmit} className='space-y-5' noValidate>
            <div className='max-w-md space-y-2'>
              <Label htmlFor='funding-amount'>Funding Amount (BDT)</Label>
              <div className='relative'>
                <span
                  className='pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm font-medium text-muted-foreground'
                  aria-hidden='true'
                >
                  ৳
                </span>
                <Input
                  id='funding-amount'
                  type='number'
                  inputMode='decimal'
                  min={MIN_FUNDING_AMOUNT}
                  step='0.01'
                  placeholder='50.00'
                  className='h-11 pl-8 text-base tabular-nums'
                  aria-invalid={Boolean(errors.amount)}
                  aria-describedby={
                    errors.amount
                      ? 'funding-amount-hint funding-amount-error'
                      : 'funding-amount-hint'
                  }
                  disabled={isSubmittingForm}
                  required
                  {...register('amount', { valueAsNumber: true })}
                />
              </div>
              <p
                id='funding-amount-hint'
                className='text-xs text-muted-foreground'
              >
                Minimum funding amount is ৳{MIN_FUNDING_AMOUNT}. Up to 2 decimal
                places.
              </p>
              <FormFieldError
                id='funding-amount-error'
                message={errors.amount?.message}
              />
            </div>

            <div className='flex justify-end border-t border-border/60 pt-4'>
              <Button
                type='submit'
                size='lg'
                className='h-10 gap-2 px-4'
                disabled={isSubmittingForm}
                aria-busy={isSubmittingForm}
              >
                {isSubmittingForm ? (
                  <>
                    <LoaderCircle
                      className='size-4 animate-spin'
                      aria-hidden='true'
                    />
                    {isRedirecting
                      ? 'Redirecting to Stripe...'
                      : 'Starting Checkout...'}
                  </>
                ) : (
                  <>
                    <CreditCard className='size-4' aria-hidden='true' />
                    Give Fund
                  </>
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card className='border-border/80 bg-card shadow-none'>
        <CardHeader className='border-b border-border/60 pb-4'>
          <CardTitle className='font-heading text-lg font-semibold'>
            My Funding History
          </CardTitle>
          <CardDescription>
            Your funding records and their verified payment statuses.
          </CardDescription>
        </CardHeader>

        <CardContent className='pt-6' aria-busy={isLoading}>
          {isLoading && fundings.length === 0 ? (
            <div
              role='status'
              aria-live='polite'
              aria-label='Loading funding history'
            >
              <div className='space-y-3 md:hidden'>
                {[0, 1, 2].map((item) => (
                  <div
                    key={item}
                    className='space-y-3 rounded-xl border border-border/80 bg-background/60 p-4'
                  >
                    <Skeleton className='h-5 w-32' />
                    <Skeleton className='h-4 w-24' />
                    <Skeleton className='h-7 w-24 rounded-full' />
                  </div>
                ))}
              </div>
              <div className='hidden md:block'>
                <Table>
                  <FundingHistoryTableHeader />
                  <TableBody>
                    {[0, 1, 2, 3].map((item) => (
                      <TableRow key={item} className='hover:bg-transparent'>
                        <TableCell className='pl-0'>
                          <Skeleton className='h-4 w-28' />
                        </TableCell>
                        <TableCell>
                          <Skeleton className='h-4 w-24' />
                        </TableCell>
                        <TableCell>
                          <Skeleton className='h-4 w-16' />
                        </TableCell>
                        <TableCell>
                          <Skeleton className='h-5 w-24 rounded-full' />
                        </TableCell>
                        <TableCell className='pr-0'>
                          <div className='flex justify-end'>
                            <Skeleton className='h-7 w-16 rounded-md' />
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
                Could not load funding history
              </h3>
              <p className='mt-1.5 max-w-[44ch] text-body-sm text-muted-foreground'>
                {error}
              </p>
              <Button
                type='button'
                variant='outline'
                size='sm'
                onClick={reloadFundingHistory}
                className='mt-5 gap-2'
              >
                <RefreshCw className='size-3.5' aria-hidden='true' />
                Try Again
              </Button>
            </div>
          ) : fundings.length === 0 ? (
            <EmptyState
              icon={Wallet}
              title='No funding records yet'
              description='Your contributions will appear here after you start a funding checkout.'
            />
          ) : (
            <>
              <div
                className={cn(
                  'space-y-3 transition-opacity md:hidden',
                  isRefreshing && 'opacity-60'
                )}
              >
                {fundings.map((funding) => (
                  <div
                    key={funding.id}
                    className='rounded-xl border border-border/80 bg-background/60 p-4'
                  >
                    <div className='flex items-start justify-between gap-3'>
                      <div className='min-w-0'>
                        <p className='font-heading text-base font-semibold text-foreground tabular-nums'>
                          {formatBdtAmount(funding.amount)}
                        </p>
                        <p className='mt-1 text-xs text-muted-foreground'>
                          {funding.currency}
                        </p>
                      </div>
                      <FundingStatusBadge status={funding.status} />
                    </div>
                    <p className='mt-3 inline-flex items-center gap-1.5 text-xs text-muted-foreground tabular-nums'>
                      <Calendar className='size-3.5 shrink-0' aria-hidden='true' />
                      {formatFundingDate(funding.createdAt)}
                    </p>
                    {funding.status === 'pending' && (
                      <Button
                        type='button'
                        variant='outline'
                        className='mt-3 min-h-10 w-full gap-1.5 text-destructive hover:text-destructive'
                        disabled={isLoading || isCanceling}
                        onClick={() => setCancelingFunding(funding)}
                      >
                        <XCircle className='size-3.5' aria-hidden='true' />
                        Cancel
                      </Button>
                    )}
                  </div>
                ))}
              </div>
              <div
                className={cn(
                  'hidden overflow-x-auto transition-opacity md:block',
                  isRefreshing && 'opacity-60'
                )}
              >
                <Table>
                  <FundingHistoryTableHeader />
                  <TableBody>
                    {fundings.map((funding) => (
                      <TableRow key={funding.id}>
                        <TableCell className='pl-0'>
                          <span className='inline-flex items-center gap-1.5 text-xs text-muted-foreground tabular-nums'>
                            <Calendar
                              className='size-3.5 shrink-0'
                              aria-hidden='true'
                            />
                            {formatFundingDate(funding.createdAt)}
                          </span>
                        </TableCell>
                        <TableCell>
                          <span className='font-heading text-sm font-semibold text-foreground tabular-nums'>
                            {formatBdtAmount(funding.amount)}
                          </span>
                        </TableCell>
                        <TableCell>
                          <span className='text-xs font-medium text-muted-foreground uppercase'>
                            {funding.currency}
                          </span>
                        </TableCell>
                        <TableCell>
                          <FundingStatusBadge status={funding.status} />
                        </TableCell>
                        <TableCell className='pr-0 text-right'>
                          {funding.status === 'pending' && (
                            <Button
                              type='button'
                              variant='outline'
                              size='sm'
                              className='gap-1.5 text-destructive hover:text-destructive'
                              disabled={isLoading || isCanceling}
                              onClick={() => setCancelingFunding(funding)}
                            >
                              <XCircle
                                className='size-3.5'
                                aria-hidden='true'
                              />
                              Cancel
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {pagination.total > 0 && (
                <div className='mt-5 flex flex-col items-center justify-between gap-3 border-t border-border/60 pt-4 sm:flex-row'>
                  <p className='text-xs text-muted-foreground tabular-nums'>
                    Showing {startItem}-{endItem} of {pagination.total}{' '}
                    {pagination.total === 1 ? 'record' : 'records'}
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

      <Dialog
        open={Boolean(cancelingFunding)}
        onOpenChange={(open) => {
          if (!open && !isCanceling) setCancelingFunding(null)
        }}
      >
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle className='font-heading text-base font-semibold'>
              Cancel Pending Funding?
            </DialogTitle>
            <DialogDescription>
              This will attempt to cancel the pending Stripe Checkout session
              {cancelingFunding
                ? ` for ${formatBdtAmount(cancelingFunding.amount)}`
                : ''}
              . Only the pending checkout is affected; completed payments
              cannot be reversed or refunded.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type='button'
              variant='outline'
              disabled={isCanceling}
              onClick={() => setCancelingFunding(null)}
            >
              Keep Checkout
            </Button>
            <Button
              type='button'
              variant='destructive'
              disabled={isCanceling}
              aria-busy={isCanceling}
              onClick={handleCancelConfirm}
            >
              {isCanceling ? (
                <>
                  <LoaderCircle
                    className='size-3.5 animate-spin'
                    aria-hidden='true'
                  />
                  Canceling...
                </>
              ) : (
                'Cancel Pending Checkout'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function FundingPageFallback() {
  return (
    <div
      role='status'
      aria-label='Loading funding page'
      className='space-y-6'
    >
      <div>
        <Skeleton className='h-8 w-40' />
        <Skeleton className='mt-2 h-4 w-80 max-w-full' />
      </div>
      <Skeleton className='h-64 w-full rounded-xl' />
      <Skeleton className='h-72 w-full rounded-xl' />
    </div>
  )
}

export default function FundingPage() {
  return (
    <RoleGuard
      allowedRoles={['admin', 'donor', 'volunteer']}
      requireActiveRoles={['admin', 'donor', 'volunteer']}
    >
      <Suspense fallback={<FundingPageFallback />}>
        <FundingContent />
      </Suspense>
    </RoleGuard>
  )
}
