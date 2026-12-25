'use client'

import { useEffect, useState } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { toast } from 'sonner'
import { AlertCircle, Check, RefreshCw, X } from 'lucide-react'

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { BloodGroupChip } from '@/components/shared/blood-group-label'
import { getLocationDisplayName } from '@/features/auth/data/bangladesh-locations-bn'
import {
  DonationRequestApiError,
  getMyEmergencyMatch,
  submitEmergencyDonorResponse,
} from '@/features/donations/services/donations'
import { formatDateTime } from '@/i18n/format'
import type { AppLocale } from '@/i18n/routing'
import type {
  DonorResponseStatus,
  MyEmergencyMatch,
} from '@/types/donation'

import { DonorResponseBadge } from './donor-response-badge'

export function DonorResponsePanel({
  donationId,
  canRespond,
}: {
  donationId: string
  canRespond: boolean
}) {
  const locale = useLocale() as AppLocale
  const t = useTranslations('EmergencyRequests.myResponse')
  const [match, setMatch] = useState<MyEmergencyMatch | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [pendingStatus, setPendingStatus] =
    useState<DonorResponseStatus | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    let isActive = true

    getMyEmergencyMatch(donationId, controller.signal)
      .then((result) => {
        if (!isActive) return
        setMatch(result)
      })
      .catch((requestError: unknown) => {
        if (
          !isActive ||
          (requestError instanceof DOMException &&
            requestError.name === 'AbortError')
        ) {
          return
        }
        if (
          requestError instanceof DonationRequestApiError &&
          requestError.statusCode === 403
        ) {
          setMatch(null)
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
  }, [donationId, reloadKey, t])

  async function confirmResponse() {
    if (!pendingStatus) return

    setIsSubmitting(true)
    try {
      const response = await submitEmergencyDonorResponse(
        donationId,
        pendingStatus
      )
      setMatch((current) =>
        current ? { ...current, response } : current
      )
      toast.success(
        t(pendingStatus === 'accepted' ? 'successAccepted' : 'successRejected')
      )
    } catch (requestError) {
      const message =
        requestError instanceof DonationRequestApiError
          ? requestError.message
          : t('errorFallback')
      setError(message)
      toast.error(message)
    } finally {
      setIsSubmitting(false)
      setPendingStatus(null)
    }
  }

  if (isLoading) {
    return (
      <p role='status' aria-live='polite' className='text-sm text-muted-foreground'>
        {t('loading')}
      </p>
    )
  }

  if (!match?.donor) return null

  const location = getLocationDisplayName(
    match.donor.upazila,
    match.donor.district,
    locale
  )
  const alreadyResponded = Boolean(match.response)

  return (
    <section aria-labelledby='my-emergency-response-title' className='mt-6'>
      <h2
        id='my-emergency-response-title'
        className='font-heading text-xl font-semibold tracking-tight text-foreground'
      >
        {t('title')}
      </h2>
      <p className='mt-1 text-body-sm text-muted-foreground'>
        {t('description')}
      </p>

      <div className='mt-4 rounded-xl border border-border/80 bg-background/70 p-4 sm:p-5'>
        <div className='flex flex-wrap items-center gap-3'>
          <Avatar className='size-11 shrink-0'>
            <AvatarImage src={match.donor.avatar ?? undefined} alt='' />
            <AvatarFallback>
              <Check className='size-4' aria-hidden='true' />
            </AvatarFallback>
          </Avatar>
          <div className='min-w-0 flex-1'>
            <p className='truncate font-medium text-foreground'>
              {match.donor.name}
            </p>
            {location && (
              <p className='mt-0.5 truncate text-xs text-muted-foreground'>
                {location}
              </p>
            )}
          </div>
          <BloodGroupChip
            value={match.donor.bloodGroup ?? ''}
            locale={locale}
          />
        </div>

        {match.response && (
          <div className='mt-4 flex flex-wrap items-center gap-3 border-t border-border/60 pt-4'>
            <DonorResponseBadge status={match.response.status} />
            <span className='text-xs text-muted-foreground'>
              {formatDateTime(match.response.respondedAt, locale)}
            </span>
          </div>
        )}

        {error && (
          <div
            role='alert'
            className='mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive'
          >
            <span className='inline-flex items-center gap-2'>
              <AlertCircle className='size-4' aria-hidden='true' />
              {error}
            </span>
            <Button
              type='button'
              variant='ghost'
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
        )}

        <div className='mt-5 flex flex-col gap-2 sm:flex-row'>
          <Button
            type='button'
            disabled={!canRespond || alreadyResponded || isSubmitting}
            onClick={() => setPendingStatus('accepted')}
            className='gap-2'
          >
            <Check className='size-4' aria-hidden='true' />
            {t('accept')}
          </Button>
          <Button
            type='button'
            variant='outline'
            disabled={!canRespond || alreadyResponded || isSubmitting}
            onClick={() => setPendingStatus('rejected')}
            className='gap-2'
          >
            <X className='size-4' aria-hidden='true' />
            {t('reject')}
          </Button>
        </div>

        {alreadyResponded && (
          <p className='mt-3 text-xs text-muted-foreground'>
            {t('alreadyResponded')}
          </p>
        )}
        {!canRespond && !alreadyResponded && (
          <p className='mt-3 text-xs text-muted-foreground'>
            {t('unavailable')}
          </p>
        )}
      </div>

      <Dialog
        open={pendingStatus !== null}
        onOpenChange={(open) => {
          if (!open && !isSubmitting) setPendingStatus(null)
        }}
      >
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>{t('confirmTitle')}</DialogTitle>
            <DialogDescription>
              {t(
                pendingStatus === 'rejected' ? 'confirmReject' : 'confirmAccept'
              )}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type='button'
              variant='outline'
              disabled={isSubmitting}
              onClick={() => setPendingStatus(null)}
            >
              {t('cancel')}
            </Button>
            <Button
              type='button'
              disabled={isSubmitting}
              onClick={() => void confirmResponse()}
            >
              {isSubmitting ? t('submitting') : t('confirm')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  )
}
