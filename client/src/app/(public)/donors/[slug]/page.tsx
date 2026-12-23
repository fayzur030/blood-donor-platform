import Link from 'next/link'
import {
  ArrowLeft,
  ArrowRight,
  MapPin,
  ShieldCheck,
  UserRound,
} from 'lucide-react'

import { BloodGroupChip } from '@/components/shared/blood-group-label'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { buttonVariants } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { HomepageMotion } from '@/components/home/homepage-motion'
import { cn } from '@/lib/utils'

type DonorDetailsPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

function getValue(value: string | string[] | undefined): string | null {
  return typeof value === 'string' && value.trim() ? value.trim() : null
}

function safeSearchPath(value: string | null) {
  if (!value) return '/search'

  try {
    const url = new URL(value, 'https://rokto-bondhu.local')
    return url.origin === 'https://rokto-bondhu.local' &&
      url.pathname === '/search'
      ? `${url.pathname}${url.search}`
      : '/search'
  } catch {
    return '/search'
  }
}

export default async function DonorDetailsPage({
  searchParams,
}: DonorDetailsPageProps) {
  const query = await searchParams
  const name = getValue(query.name)
  const avatar = getValue(query.avatar)
  const bloodGroup = getValue(query.bloodGroup)
  const district = getValue(query.district)
  const upazila = getValue(query.upazila)
  const backHref = safeSearchPath(getValue(query.returnTo))
  const location = [upazila, district].filter(Boolean).join(', ')

  return (
    <HomepageMotion>
      <main className='mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8'>
        <Link
          href={backHref}
          className='home-reveal home-hover-button mb-5 inline-flex items-center gap-2 rounded-md text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
        >
          <ArrowLeft className='size-4' aria-hidden='true' />
          Back to search
        </Link>

        {name ? (
          <section className='home-reveal overflow-hidden rounded-2xl border border-border/80 bg-card shadow-sm'>
            <div className='border-b border-border/70 bg-gradient-to-br from-primary/10 via-card to-card px-5 py-7 sm:px-8 sm:py-9'>
              <div className='flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between'>
                <div className='flex min-w-0 items-center gap-4 sm:gap-5'>
                  <Avatar
                    size='lg'
                    className='size-20 shrink-0 ring-4 ring-background shadow-sm sm:size-24'
                  >
                    <AvatarImage
                      src={avatar ?? undefined}
                      alt={`${name} profile`}
                    />
                    <AvatarFallback>
                      <UserRound className='size-8' aria-hidden='true' />
                    </AvatarFallback>
                  </Avatar>
                  <div className='min-w-0'>
                    <p className='mb-1 text-sm font-semibold text-primary'>
                      Donor profile
                    </p>
                    <h1 className='break-words font-heading text-2xl font-semibold tracking-tight text-foreground sm:text-3xl'>
                      {name}
                    </h1>
                    {location && (
                      <p className='mt-2 flex items-center gap-2 text-sm text-muted-foreground'>
                        <MapPin
                          className='size-4 shrink-0 text-primary'
                          aria-hidden='true'
                        />
                        {location}
                      </p>
                    )}
                  </div>
                </div>
                {bloodGroup && (
                  <BloodGroupChip
                    value={bloodGroup}
                    className='w-fit px-4 py-2 text-base'
                  />
                )}
              </div>
            </div>

            <CardContent className='grid gap-6 p-5 sm:p-7 lg:grid-cols-[minmax(0,1fr)_minmax(250px,0.75fr)] lg:p-8'>
              <section
                className='home-reveal'
                aria-labelledby='public-donor-info-heading'
              >
                <h2
                  id='public-donor-info-heading'
                  className='font-heading text-lg font-semibold text-foreground'
                >
                  Public information
                </h2>
                <p className='mt-1 text-sm text-muted-foreground'>
                  Information shared to help people find a donor nearby.
                </p>
                <div className='mt-4 grid gap-3 sm:grid-cols-2'>
                  <div className='rounded-xl border border-border/70 bg-background/70 p-4'>
                    <p className='text-xs font-semibold text-muted-foreground'>
                      Name
                    </p>
                    <p className='mt-2 break-words text-sm font-medium text-foreground'>
                      {name}
                    </p>
                  </div>
                  {bloodGroup && (
                    <div className='rounded-xl border border-border/70 bg-background/70 p-4'>
                      <p className='text-xs font-semibold text-muted-foreground'>
                        Blood group
                      </p>
                      <div className='mt-2'>
                        <BloodGroupChip value={bloodGroup} />
                      </div>
                    </div>
                  )}
                  {district && (
                    <div className='rounded-xl border border-border/70 bg-background/70 p-4'>
                      <p className='text-xs font-semibold text-muted-foreground'>
                        District
                      </p>
                      <p className='mt-2 text-sm font-medium text-foreground'>
                        {district}
                      </p>
                    </div>
                  )}
                  {upazila && (
                    <div className='rounded-xl border border-border/70 bg-background/70 p-4'>
                      <p className='text-xs font-semibold text-muted-foreground'>
                        Upazila
                      </p>
                      <p className='mt-2 text-sm font-medium text-foreground'>
                        {upazila}
                      </p>
                    </div>
                  )}
                </div>
              </section>

              <aside
                className='home-reveal flex flex-col rounded-xl border border-border/80 bg-muted/25 p-5 sm:p-6'
                aria-label='Donor search action'
              >
                <span className='flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary'>
                  <ShieldCheck className='size-5' aria-hidden='true' />
                </span>
                <h2 className='mt-4 font-heading text-lg font-semibold text-foreground'>
                  Find a suitable match
                </h2>
                <p className='mt-2 text-sm leading-relaxed text-muted-foreground'>
                  Use the search filters to compare available donor profiles by
                  blood group and location.
                </p>
                <Link
                  href={backHref}
                  className={cn(
                    buttonVariants({ variant: 'default', size: 'lg' }),
                    'home-hover-button mt-5 w-full justify-center gap-2 py-4.5'
                  )}
                >
                  Back to search{' '}
                  <ArrowRight className='size-4' aria-hidden='true' />
                </Link>
              </aside>
            </CardContent>
          </section>
        ) : (
          <Card className='home-reveal border-border/80 bg-card shadow-sm'>
            <CardContent className='flex flex-col items-center px-6 py-10 text-center'>
              <span className='flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground'>
                <UserRound className='size-5' aria-hidden='true' />
              </span>
              <h1 className='mt-4 font-heading text-lg font-semibold text-foreground'>
                Donor details unavailable
              </h1>
              <p className='mt-2 max-w-md text-sm text-muted-foreground'>
                Open a donor profile from the search results to view its public
                information.
              </p>
              <Link
                href='/search'
                className={cn(
                  buttonVariants({ variant: 'outline' }),
                  'home-hover-button mt-5 gap-2'
                )}
              >
                <ArrowLeft className='size-4' aria-hidden='true' /> Find a donor
              </Link>
            </CardContent>
          </Card>
        )}
      </main>
    </HomepageMotion>
  )
}
