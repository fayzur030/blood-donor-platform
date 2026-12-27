'use client'

import { useEffect, useState, type ReactNode } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { Link, useRouter } from '@/i18n/navigation'
import {
  AlertCircle,
  ArrowLeft,
  CalendarDays,
  Clock3,
  Flag,
  Hourglass,
  RefreshCw,
} from 'lucide-react'

import { BloodGroupChip } from '@/components/shared/blood-group-label'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { HomepageMotion } from '@/components/home/homepage-motion'
import { ReportRequestDialog } from '@/features/reports/components/report-request-dialog'
import {
  DonationRequestApiError,
  getDonationRequest,
} from '@/features/donations/services/donations'
import { getLocationDisplayName } from '@/features/auth/data/bangladesh-locations-bn'
import { formatClockTime, formatDate, formatDateTime } from '@/i18n/format'
import { authClient } from '@/lib/auth-client'
import { cn } from '@/lib/utils'
import type { AppLocale } from '@/i18n/routing'
import type { DonationRequestRecord } from '@/types/donation'

import { DonorResponsePanel } from './donor-response-panel'
import { EmergencyResponsesPanel } from './emergency-responses-panel'
import { EmergencyUrgencyBadge } from './emergency-urgency-badge'
import { MatchedDonorsPanel } from './matched-donors-panel'

function DetailItem({
  label,
  children,
}: {
  label: string
  children: ReactNode
}) {
  return (
    <div className='min-w-0 rounded-xl border border-border/70 bg-background/70 p-4 sm:p-5'>
      <p className='text-xs font-semibold text-muted-foreground'>{label}</p>
      <div className='mt-2 break-words text-sm leading-relaxed text-foreground'>
        {children}
      </div>
    </div>
  )
}

export function EmergencyRequestDetails({
  donationId,
}: {
  donationId: string
}) {
  const locale = useLocale() as AppLocale
  const t = useTranslations('EmergencyRequests.details')
  const tReports = useTranslations('Reports.action')
  const router = useRouter()
  const { data: session, isPending: isSessionPending } = authClient.useSession()
  const [request, setRequest] = useState<DonationRequestRecord | null>(null)
  const [isExpired, setIsExpired] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [isReportDialogOpen, setIsReportDialogOpen] = useState(false)
  const isSignedIn = Boolean(session?.user)

  useEffect(() => {
    if (isSessionPending || !isSignedIn || !donationId) return

    const controller = new AbortController()
    let isActive = true

    getDonationRequest(donationId, controller.signal)
      .then((result) => {
        if (!isActive) return
        if (result.requestType !== 'emergency') {
          setError(t('notFound'))
          setRequest(null)
          return
        }
        setRequest(result)
        setIsExpired(
          Boolean(
            result.expiresAt &&
              new Date(result.expiresAt).getTime() <= Date.now()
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
  }, [donationId, isSessionPending, isSignedIn, reloadKey, t])

  useEffect(() => {
    if (isSessionPending || isSignedIn) return
    const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`
    router.replace(`/login?redirectTo=${encodeURIComponent(currentUrl)}`)
  }, [isSessionPending, isSignedIn, router])

  if (isSessionPending) {
    return (
      <div className='mx-auto w-full max-w-5xl px-4 py-12 sm:px-6 lg:px-8'>
        <p role='status' className='text-sm text-muted-foreground'>
          {t('loading')}
        </p>
      </div>
    )
  }

  if (!isSignedIn) return null

  const location = request
    ? getLocationDisplayName(request.upazila, request.district, locale)
    : ''

  return (
    <HomepageMotion>
      <div className='mx-auto w-full max-w-5xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8'>
        <Link
          href='/emergency-requests'
          className={cn(
            buttonVariants({ variant: 'ghost', size: 'sm' }),
            'home-hover-button mb-6 gap-2 px-2 text-muted-foreground'
          )}
        >
          <ArrowLeft className='size-4' aria-hidden='true' />
          {t('backToRequests')}
        </Link>

        {isLoading ? (
          <div className='space-y-4' role='status' aria-live='polite'>
            <Skeleton className='h-8 w-2/3' />
            <Skeleton className='h-5 w-1/3' />
            <div className='grid gap-4 sm:grid-cols-2'>
              {[0, 1, 2, 3].map((item) => (
                <Skeleton key={item} className='h-24 w-full rounded-xl' />
              ))}
            </div>
          </div>
        ) : error || !request ? (
          <div
            role='alert'
            className='rounded-xl border border-dashed border-border bg-muted/25 px-6 py-10 text-center'
          >
            <AlertCircle
              className='mx-auto size-6 text-destructive'
              aria-hidden='true'
            />
            <h1 className='mt-4 font-heading text-xl font-semibold text-foreground'>
              {t('errorTitle')}
            </h1>
            <p className='mt-2 text-body-sm text-muted-foreground'>
              {error ?? t('notFound')}
            </p>
            <div className='mt-5 flex justify-center gap-2'>
              <Button
                type='button'
                variant='outline'
                size='sm'
                onClick={() => {
                  setIsLoading(true)
                  setError(null)
                  setReloadKey((key) => key + 1)
                }}
                className='gap-2'
              >
                <RefreshCw className='size-3.5' aria-hidden='true' />
                {t('tryAgain')}
              </Button>
            </div>
          </div>
        ) : (
          <>
            <div className='rounded-2xl border border-border/80 bg-card p-5 shadow-sm sm:p-7'>
              <div className='flex flex-wrap items-center gap-2'>
                <BloodGroupChip value={request.bloodGroup} locale={locale} />
                <EmergencyUrgencyBadge
                  level={
                    request.urgencyLevel === 'critical' ||
                    request.urgencyLevel === 'urgent'
                      ? request.urgencyLevel
                      : 'normal'
                  }
                />
                {isExpired && (
                  <span className='rounded-full border border-destructive/30 bg-destructive/5 px-2.5 py-0.5 text-xs font-medium text-destructive'>
                    {t('expired')}
                  </span>
                )}
                <Button
                  type='button'
                  variant='ghost'
                  size='sm'
                  onClick={() => setIsReportDialogOpen(true)}
                  className='gap-1.5 text-muted-foreground'
                >
                  <Flag className='size-3.5' aria-hidden='true' />
                  {tReports('reportRequest')}
                </Button>
              </div>

              <h1 className='mt-4 font-heading text-2xl font-semibold tracking-tight text-foreground sm:text-3xl'>
                {t('title', { name: request.recipientName })}
              </h1>
              <p className='mt-2 max-w-[60ch] text-body-sm text-muted-foreground'>
                {t('intro')}
              </p>

              <div className='mt-6 grid gap-3 sm:grid-cols-2'>
                <DetailItem label={t('recipientName')}>
                  {request.recipientName}
                </DetailItem>
                <DetailItem label={t('hospitalName')}>
                  {request.hospitalName}
                </DetailItem>
                {request.contactInfo && (
                  <DetailItem label={t('contactInfo')}>
                    {request.contactInfo}
                  </DetailItem>
                )}
                <DetailItem label={t('donationDate')}>
                  <span className='inline-flex items-center gap-2'>
                    <CalendarDays className='size-4 text-primary' aria-hidden='true' />
                    {formatDate(request.donationDate, locale)}
                  </span>
                </DetailItem>
                <DetailItem label={t('donationTime')}>
                  <span className='inline-flex items-center gap-2'>
                    <Clock3 className='size-4 text-primary' aria-hidden='true' />
                    {formatClockTime(request.donationTime, locale)}
                  </span>
                </DetailItem>
                {location && (
                  <DetailItem label={t('location')}>{location}</DetailItem>
                )}
                {request.expiresAt && (
                  <DetailItem label={t('expiresAt')}>
                    <span className='inline-flex items-center gap-2'>
                      <Hourglass className='size-4 text-primary' aria-hidden='true' />
                      {formatDateTime(request.expiresAt, locale)}
                    </span>
                  </DetailItem>
                )}
                <DetailItem label={t('fullAddress')}>
                  {request.fullAddress}
                </DetailItem>
                <DetailItem label={t('requestMessage')}>
                  {request.requestMessage}
                </DetailItem>
              </div>
            </div>

            <Card className='mt-6 border-border/80 bg-card'>
              <CardContent className='p-5 sm:p-6'>
                <DonorResponsePanel
                  donationId={donationId}
                  canRespond={request.status === 'pending' && !isExpired}
                />
              </CardContent>
            </Card>

            <Card className='mt-6 border-border/80 bg-card'>
              <CardContent className='p-5 sm:p-6'>
                <MatchedDonorsPanel donationId={donationId} />
              </CardContent>
            </Card>

            <ReportRequestDialog
              open={isReportDialogOpen}
              onOpenChange={setIsReportDialogOpen}
              targetId={donationId}
            />

            <Card className='mt-6 border-border/80 bg-card'>
              <CardContent className='p-5 sm:p-6'>
                <EmergencyResponsesPanel donationId={donationId} />
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </HomepageMotion>
  )
}
