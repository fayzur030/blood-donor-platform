'use client'

import { useEffect, useState } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { AlertCircle, RefreshCw, Users } from 'lucide-react'

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { BloodGroupChip } from '@/components/shared/blood-group-label'
import { getLocationDisplayName } from '@/features/auth/data/bangladesh-locations-bn'
import {
  DonationRequestApiError,
  getEmergencyRequestResponses,
} from '@/features/donations/services/donations'
import { formatDateTime } from '@/i18n/format'
import type { AppLocale } from '@/i18n/routing'
import type { EmergencyDonorResponse } from '@/types/donation'

import { DonorResponseBadge } from './donor-response-badge'

export function EmergencyResponsesPanel({ donationId }: { donationId: string }) {
  const locale = useLocale() as AppLocale
  const t = useTranslations('EmergencyRequests.responseList')
  const [responses, setResponses] = useState<EmergencyDonorResponse[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isUnauthorized, setIsUnauthorized] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    let isActive = true

    getEmergencyRequestResponses(donationId, controller.signal)
      .then((result) => {
        if (!isActive) return
        setResponses(result)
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
          setIsUnauthorized(true)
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

  if (isUnauthorized) return null

  return (
    <section aria-labelledby='emergency-responses-title' className='mt-6'>
      <div className='mb-4 flex flex-wrap items-center justify-between gap-3'>
        <div>
          <h2
            id='emergency-responses-title'
            className='font-heading text-xl font-semibold tracking-tight text-foreground'
          >
            {t('title')}
          </h2>
          <p className='mt-1 text-body-sm text-muted-foreground'>
            {t('description')}
          </p>
        </div>
        {error && (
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
        )}
      </div>

      {isLoading ? (
        <p role='status' aria-live='polite' className='text-sm text-muted-foreground'>
          {t('loading')}
        </p>
      ) : error ? (
        <div
          role='alert'
          className='flex items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive'
        >
          <AlertCircle className='mt-0.5 size-4 shrink-0' aria-hidden='true' />
          <span>{error}</span>
        </div>
      ) : responses.length === 0 ? (
        <p className='rounded-xl border border-dashed border-border bg-muted/25 px-5 py-8 text-center text-sm text-muted-foreground'>
          {t('empty')}
        </p>
      ) : (
        <ul className='grid list-none gap-3 p-0 sm:grid-cols-2'>
          {responses.map((response) => {
            const location = getLocationDisplayName(
              response.upazila,
              response.district,
              locale
            )

            return (
              <li key={`${response.donorId}-${response.respondedAt}`}>
                <Card className='h-full border-border/80 bg-card'>
                  <CardContent className='flex flex-col gap-3 p-4'>
                    <div className='flex items-center gap-3'>
                      <Avatar className='size-11 shrink-0'>
                        <AvatarImage src={response.avatar ?? undefined} alt='' />
                        <AvatarFallback>
                          <Users className='size-4' aria-hidden='true' />
                        </AvatarFallback>
                      </Avatar>
                      <div className='min-w-0 flex-1'>
                        <p className='truncate font-medium text-foreground'>
                          {response.name}
                        </p>
                        {location && (
                          <p className='mt-0.5 truncate text-xs text-muted-foreground'>
                            {location}
                          </p>
                        )}
                      </div>
                      <BloodGroupChip
                        value={response.bloodGroup ?? ''}
                        locale={locale}
                      />
                    </div>
                    <div className='flex flex-wrap items-center gap-2 border-t border-border/60 pt-3'>
                      <DonorResponseBadge status={response.status} />
                      <span className='text-xs text-muted-foreground'>
                        {formatDateTime(response.respondedAt, locale)}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
