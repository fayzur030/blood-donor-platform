'use client'

import { Suspense, useEffect, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import {
  AlertCircle,
  CheckCircle2,
  LoaderCircle,
  Wallet,
  XCircle,
} from 'lucide-react'

import { buttonVariants } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import RoleGuard from '@/components/auth/RoleGuard'
import {
  FundingApiError,
  getFundingCheckoutStatus,
} from '@/features/funding/services/funding'
import type {
  FundingCheckoutStatusResponse,
  FundingStatus,
} from '@/features/funding/types'

type VerificationState =
  | { state: 'loading' }
  | { state: 'invalid' }
  | { state: 'error'; message: string }
  | { state: 'verified'; payment: FundingCheckoutStatusResponse }

function formatBdtAmount(amount: number) {
  return `৳${amount.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

function PaymentSuccessContent() {
  const searchParams = useSearchParams()
  const sessionId = searchParams.get('session_id')
  const [verification, setVerification] = useState<VerificationState>({
    state: sessionId ? 'loading' : 'invalid',
  })

  useEffect(() => {
    if (!sessionId) return

    const checkoutSessionId = sessionId

    let isActive = true
    let retryTimer: ReturnType<typeof setTimeout> | undefined

    async function verifyPayment() {
      try {
        const payment = await getFundingCheckoutStatus(checkoutSessionId)

        if (!isActive) return

        setVerification({ state: 'verified', payment })

        if (payment.status === 'pending') {
          retryTimer = setTimeout(verifyPayment, 2000)
        }
      } catch (requestError) {
        if (!isActive) return

        setVerification({
          state: 'error',
          message:
            requestError instanceof FundingApiError
              ? requestError.message
              : 'Your payment status could not be verified. Please try again.',
        })
      }
    }

    verifyPayment()

    return () => {
      isActive = false
      if (retryTimer) clearTimeout(retryTimer)
    }
  }, [sessionId])

  const payment =
    verification.state === 'verified' ? verification.payment : null

  const statusContent = {
    completed: {
      icon: CheckCircle2,
      title: 'Payment successful',
      description:
        'Your funding payment has been verified and recorded successfully.',
      iconClassName: 'text-status-done-fg',
      containerClassName: 'bg-status-done-bg',
    },
    pending: {
      icon: LoaderCircle,
      title: 'Payment is processing',
      description:
        'Stripe has returned your Checkout Session, but the payment is still being verified. This page will update automatically.',
      iconClassName: 'animate-spin text-status-inprogress-fg',
      containerClassName: 'bg-status-inprogress-bg',
    },
    failed: {
      icon: XCircle,
      title: 'Payment failed',
      description:
        'Stripe did not complete this payment. No completed funding record was created.',
      iconClassName: 'text-status-canceled-fg',
      containerClassName: 'bg-status-canceled-bg',
    },
    canceled: {
      icon: XCircle,
      title: 'Payment canceled',
      description:
        'This Checkout Session was canceled and has not been marked as completed.',
      iconClassName: 'text-status-canceled-fg',
      containerClassName: 'bg-status-canceled-bg',
    },
  } satisfies Record<
    FundingStatus,
    {
      icon: typeof CheckCircle2
      title: string
      description: string
      iconClassName: string
      containerClassName: string
    }
  >

  const content =
    verification.state === 'invalid'
      ? {
          icon: AlertCircle,
          title: 'Invalid payment session',
          description:
            'No valid Stripe Checkout Session was provided. Please start a new funding checkout.',
          iconClassName: 'text-destructive',
          containerClassName: 'bg-destructive/10',
        }
      : verification.state === 'error'
        ? {
            icon: AlertCircle,
            title: 'Payment status unavailable',
            description: verification.message,
            iconClassName: 'text-destructive',
            containerClassName: 'bg-destructive/10',
          }
        : verification.state === 'loading'
          ? {
              icon: LoaderCircle,
              title: 'Verifying your payment',
              description:
                'Checking the Stripe Checkout Session and your funding record...',
              iconClassName: 'animate-spin text-primary',
              containerClassName: 'bg-primary/10',
            }
          : payment
            ? statusContent[payment.status]
            : statusContent.pending

  const StatusIcon = content.icon

  return (
    <Card className='mx-auto max-w-2xl border-border/80 bg-card shadow-none'>
      <CardHeader className='border-b border-border/60 pb-4 text-center'>
        <div
          className={`mx-auto flex size-14 items-center justify-center rounded-full ${content.containerClassName}`}
        >
          <StatusIcon
            className={`size-7 ${content.iconClassName}`}
            aria-hidden='true'
          />
        </div>
        <CardTitle className='mt-4 font-heading text-xl font-semibold'>
          {content.title}
        </CardTitle>
        <CardDescription>{content.description}</CardDescription>
      </CardHeader>
      <CardContent className='space-y-5 pt-6'>
        {payment && (
          <dl className='grid grid-cols-2 gap-4 rounded-lg border border-border/60 p-4 text-sm'>
            <div>
              <dt className='text-muted-foreground'>Amount</dt>
              <dd className='mt-1 font-semibold tabular-nums'>
                {formatBdtAmount(payment.amount)}
              </dd>
            </div>
            <div>
              <dt className='text-muted-foreground'>Payment status</dt>
              <dd className='mt-1 font-semibold capitalize'>{payment.status}</dd>
            </div>
          </dl>
        )}
        <div className='flex justify-center'>
          <Link
            href='/dashboard/funding'
            className={buttonVariants({ variant: 'default', size: 'default' })}
          >
            <Wallet className='size-4' aria-hidden='true' />
            Return to Funding
          </Link>
        </div>
      </CardContent>
    </Card>
  )
}

function PaymentSuccessFallback() {
  return (
    <div role='status' className='flex min-h-[40vh] items-center justify-center'>
      <LoaderCircle
        className='size-6 animate-spin text-primary'
        aria-hidden='true'
      />
    </div>
  )
}

export default function PaymentSuccessPage() {
  return (
    <RoleGuard
      allowedRoles={['admin', 'donor', 'volunteer']}
      requireActiveRoles={['admin', 'donor', 'volunteer']}
    >
      <Suspense fallback={<PaymentSuccessFallback />}>
        <PaymentSuccessContent />
      </Suspense>
    </RoleGuard>
  )
}
