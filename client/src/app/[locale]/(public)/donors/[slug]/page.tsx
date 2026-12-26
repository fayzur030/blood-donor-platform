import type { Metadata } from 'next'
import { cookies } from 'next/headers'
import { getTranslations } from 'next-intl/server'
import { Link } from '@/i18n/navigation'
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
import {
  getDistrictDisplayName,
  getLocationDisplayName,
  getUpazilaDisplayName,
} from '@/features/auth/data/bangladesh-locations-bn'
import { getPublicDonor } from '@/features/donors/services/donors'
import { resolveAppLocale } from '@/i18n/locales'
import { getPageMetadata } from '@/i18n/metadata'
import type { DonorSearchResult } from '@/types/donor'

type DonorDetailsPageProps = {
  params: Promise<{ locale: string; slug: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export async function generateMetadata({
  params,
}: Pick<DonorDetailsPageProps, 'params'>): Promise<Metadata> {
  const { locale, slug } = await params
  return getPageMetadata(
    resolveAppLocale(locale),
    'donorDetails',
    `/donors/${encodeURIComponent(slug)}`
  )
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

async function loadPublicDonor(
  donorId: string,
  cookie?: string
): Promise<DonorSearchResult | null> {
  try {
    return await getPublicDonor(donorId, cookie ? { cookie } : undefined)
  } catch {
    return null
  }
}

export default async function DonorDetailsPage({
  params,
  searchParams,
}: DonorDetailsPageProps) {
  const { locale, slug } = await params
  const appLocale = resolveAppLocale(locale)
  const t = await getTranslations('DonorDetails')
  const query = await searchParams
  const cookieStore = await cookies()
  const cookie = cookieStore.toString()
  const donor = await loadPublicDonor(slug, cookie)
  const backHref = safeSearchPath(getValue(query.returnTo))
  const location = donor
    ? getLocationDisplayName(donor.upazila, donor.district, appLocale)
    : ''

  return (
    <HomepageMotion>
      <main className='mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8'>
        <Link
          href={backHref}
          className='home-reveal home-hover-button mb-5 inline-flex items-center gap-2 rounded-md text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
        >
          <ArrowLeft className='size-4' aria-hidden='true' />
          {t('backToSearch')}
        </Link>

        {donor ? (
          <section className='home-reveal overflow-hidden rounded-2xl border border-border/80 bg-card shadow-sm'>
            <div className='border-b border-border/70 bg-gradient-to-br from-primary/10 via-card to-card px-5 py-7 sm:px-8 sm:py-9'>
              <div className='flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between'>
                <div className='flex min-w-0 items-center gap-4 sm:gap-5'>
                  <Avatar
                    size='lg'
                    className='size-20 shrink-0 ring-4 ring-background shadow-sm sm:size-24'
                  >
                    <AvatarImage
                      src={donor.avatar ?? undefined}
                      alt={t('profileAlt', { name: donor.name })}
                    />
                    <AvatarFallback>
                      <UserRound className='size-8' aria-hidden='true' />
                    </AvatarFallback>
                  </Avatar>
                  <div className='min-w-0'>
                    <p className='mb-1 text-sm font-semibold text-primary'>
                      {t('badge')}
                    </p>
                    <h1 className='break-words font-heading text-2xl font-semibold tracking-tight text-foreground sm:text-3xl'>
                      {donor.name}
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
                {donor.bloodGroup && (
                  <BloodGroupChip
                    value={donor.bloodGroup}
                    locale={appLocale}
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
                  {t('publicInfo')}
                </h2>
                <p className='mt-1 text-sm text-muted-foreground'>
                  {t('publicInfoDescription')}
                </p>
                <div className='mt-4 grid gap-3 sm:grid-cols-2'>
                  <div className='rounded-xl border border-border/70 bg-background/70 p-4'>
                    <p className='text-xs font-semibold text-muted-foreground'>
                      {t('name')}
                    </p>
                    <p className='mt-2 break-words text-sm font-medium text-foreground'>
                      {donor.name}
                    </p>
                  </div>
                  {donor.bloodGroup && (
                    <div className='rounded-xl border border-border/70 bg-background/70 p-4'>
                      <p className='text-xs font-semibold text-muted-foreground'>
                        {t('bloodGroup')}
                      </p>
                      <div className='mt-2'>
                        <BloodGroupChip
                          value={donor.bloodGroup}
                          locale={appLocale}
                        />
                      </div>
                    </div>
                  )}
                  {donor.district && (
                    <div className='rounded-xl border border-border/70 bg-background/70 p-4'>
                      <p className='text-xs font-semibold text-muted-foreground'>
                        {t('district')}
                      </p>
                      <p className='mt-2 text-sm font-medium text-foreground'>
                        {getDistrictDisplayName(donor.district, appLocale)}
                      </p>
                    </div>
                  )}
                  {donor.upazila && (
                    <div className='rounded-xl border border-border/70 bg-background/70 p-4'>
                      <p className='text-xs font-semibold text-muted-foreground'>
                        {t('upazila')}
                      </p>
                      <p className='mt-2 text-sm font-medium text-foreground'>
                        {getUpazilaDisplayName(donor.upazila, appLocale)}
                      </p>
                    </div>
                  )}
                </div>
              </section>

              <aside
                className='home-reveal flex flex-col rounded-xl border border-border/80 bg-muted/25 p-5 sm:p-6'
                aria-label={t('actionAria')}
              >
                <span className='flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary'>
                  <ShieldCheck className='size-5' aria-hidden='true' />
                </span>
                <h2 className='mt-4 font-heading text-lg font-semibold text-foreground'>
                  {t('matchTitle')}
                </h2>
                <p className='mt-2 text-sm leading-relaxed text-muted-foreground'>
                  {t('matchDescription')}
                </p>
                <Link
                  href={backHref}
                  className={cn(
                    buttonVariants({ variant: 'default', size: 'lg' }),
                    'home-hover-button mt-5 w-full justify-center gap-2 py-4.5'
                  )}
                >
                  {t('backAction')}{' '}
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
                {t('unavailableTitle')}
              </h1>
              <p className='mt-2 max-w-md text-sm text-muted-foreground'>
                {t('unavailableDescription')}
              </p>
              <Link
                href='/search'
                className={cn(
                  buttonVariants({ variant: 'outline' }),
                  'home-hover-button mt-5 gap-2'
                )}
              >
                <ArrowLeft className='size-4' aria-hidden='true' />{' '}
                {t('findDonor')}
              </Link>
            </CardContent>
          </Card>
        )}
      </main>
    </HomepageMotion>
  )
}
