'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'

import { buttonVariants } from '@/components/ui/button'
import { PublicDonationRequestCard } from '@/features/donations/components/public-donation-request-card'
import { getPendingDonationRequests } from '@/features/donations/services/donations'
import type { PublicDonationRequestRecord } from '@/types/donation'
import { cn } from '@/lib/utils'

const HOMEPAGE_REQUEST_LIMIT = 3

export function PublicDonationRequests() {
  const [requests, setRequests] = useState<PublicDonationRequestRecord[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [hasError, setHasError] = useState(false)

  useEffect(() => {
    const controller = new AbortController()

    getPendingDonationRequests(
      { page: 1, limit: HOMEPAGE_REQUEST_LIMIT },
      controller.signal,
    )
      .then((result) => setRequests(result.requests))
      .catch((error: unknown) => {
        if (!(error instanceof DOMException && error.name === 'AbortError')) {
          setHasError(true)
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false)
      })

    return () => controller.abort()
  }, [])

  return (
    <section
      aria-labelledby='homepage-requests-title'
      className='border-t border-border/60 bg-background py-14 sm:py-18 lg:py-22'
    >
      <div className='mx-auto w-full max-w-350 px-4 sm:px-6 lg:px-8'>
        <div className='flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between'>
          <div className='home-reveal max-w-2xl'>
            <h2
              id='homepage-requests-title'
              className='font-heading text-2xl font-semibold tracking-tight text-foreground sm:text-3xl'
            >
              People who need a donor
            </h2>
            <p className='mt-3 text-base leading-relaxed text-muted-foreground'>
              Current pending requests from across the community.
            </p>
          </div>
          <Link
            href='/donation-requests'
            className={cn(buttonVariants({ variant: 'outline' }), 'home-reveal home-hover-button w-fit gap-2')}
          >
            Browse all requests
            <ArrowRight className='size-4' aria-hidden='true' />
          </Link>
        </div>

        {isLoading ? (
          <p className='home-reveal mt-8 text-sm text-muted-foreground' role='status'>
            Loading pending requests…
          </p>
        ) : hasError ? (
          <p className='home-reveal mt-8 text-sm text-muted-foreground' role='status'>
            Pending requests are unavailable right now. Please browse all requests to try again.
          </p>
        ) : requests.length === 0 ? (
          <p className='home-reveal mt-8 rounded-xl border border-border/70 bg-card px-5 py-6 text-sm text-muted-foreground'>
            There are no pending requests at the moment.
          </p>
        ) : (
          <ul className='home-reveal-stagger mt-8 grid list-none gap-4 p-0 md:grid-cols-2 xl:grid-cols-3'>
            {requests.map((request) => (
              <li key={request.id} className='home-reveal h-full'>
                <PublicDonationRequestCard request={request} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
