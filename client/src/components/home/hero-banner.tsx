'use client'

import { useSyncExternalStore } from 'react'
import Image from 'next/image'
import { useTranslations } from 'next-intl'
import { motion } from 'framer-motion'
import { Droplets, Search, UserRoundPlus } from 'lucide-react'

import { Link } from '@/i18n/navigation'
import { buttonVariants } from '@/components/ui/button'
import { geistSans } from '@/lib/fonts'
import { cn } from '@/lib/utils'

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'

function subscribeToReducedMotion(onStoreChange: () => void) {
  const mediaQuery = window.matchMedia(REDUCED_MOTION_QUERY)
  mediaQuery.addEventListener?.('change', onStoreChange)
  return () => mediaQuery.removeEventListener?.('change', onStoreChange)
}

function getReducedMotionSnapshot() {
  return window.matchMedia(REDUCED_MOTION_QUERY).matches
}

function getReducedMotionServerSnapshot() {
  return false
}

export function HeroBanner() {
  const t = useTranslations('Home.hero')
  const prefersReducedMotion = useSyncExternalStore(
    subscribeToReducedMotion,
    getReducedMotionSnapshot,
    getReducedMotionServerSnapshot
  )

  const fadeUp = (delay: number) =>
    prefersReducedMotion
      ? {}
      : {
          initial: { opacity: 0, y: 24 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.55, delay, ease: 'easeOut' as const },
        }

  return (
    <section
      aria-labelledby='hero-heading'
      className={cn(
        geistSans.className,
        'relative isolate overflow-hidden bg-background'
      )}
    >
      {/* Decorative background layers */}
      <div aria-hidden='true' className='pointer-events-none absolute inset-0'>
        <div className='absolute inset-y-0 right-0 hidden w-[55%] bg-linear-to-l from-primary/12 via-primary/5 to-transparent lg:block' />
        <div className='absolute -top-24 -right-20 size-72 rounded-full bg-primary/10 blur-3xl sm:size-96' />
        <div className='absolute -bottom-32 -left-24 size-64 rounded-full bg-secondary/10 blur-3xl sm:size-80' />
        <div className='hero-grid-pattern absolute inset-0 opacity-60' />
      </div>

      <div className='relative mx-auto grid max-w-350 items-center gap-12 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:gap-16 lg:px-8 lg:py-24'>
        {/* Hero Content */}
        <motion.div
          {...fadeUp(0)}
          className='max-w-2xl text-left'
        >
          <motion.p
            {...fadeUp(0.05)}
            className='mb-6 inline-flex items-center gap-2 rounded-full border border-primary/15 bg-primary/10 px-3.5 py-1.5 text-sm font-semibold text-primary shadow-sm shadow-primary/5'
          >
            <span
              aria-hidden='true'
              className='size-2 rounded-full bg-primary shadow-[0_0_0_4px] shadow-primary/15'
            />
            {t('eyebrow')}
          </motion.p>

          <motion.h1
            {...fadeUp(0.12)}
            id='hero-heading'
            className='font-heading text-[clamp(2.7rem,5.4vw,5rem)] leading-[1.03] font-extrabold tracking-[-0.035em] text-balance text-foreground'
          >
            {t('titleLine1')}
            <br className='hidden sm:block' />{' '}
            <span className='bg-linear-to-r from-primary via-[var(--brand-hemoglobin-500)] to-secondary bg-clip-text text-transparent'>
              {t('titleLine2')}
            </span>
          </motion.h1>

          <motion.p
            {...fadeUp(0.2)}
            className='mt-6 max-w-[54ch] text-base leading-relaxed text-muted-foreground sm:text-lg'
          >
            {t('description')}
          </motion.p>

          {/* Hero Buttons */}
          <motion.div
            {...fadeUp(0.28)}
            className='mt-9 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:gap-4'
          >
            <Link
              href='/search'
              className={cn(
                buttonVariants({ size: 'lg' }),
                'hero-cta-primary h-12 justify-center gap-2 rounded-xl px-6 text-base font-semibold shadow-lg shadow-primary/20 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2'
              )}
            >
              <Search className='size-4.5' aria-hidden='true' />
              {t('findDonors')}
            </Link>

            <Link
              href='/register'
              className={cn(
                buttonVariants({ variant: 'outline', size: 'lg' }),
                'hero-cta-outline h-12 justify-center gap-2 rounded-xl border-primary/35 bg-background/70 px-6 text-base font-semibold text-primary backdrop-blur-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2'
              )}
            >
              <UserRoundPlus className='size-4.5' aria-hidden='true' />
              {t('becomeDonor')}
            </Link>
          </motion.div>
        </motion.div>

        {/* Hero Image */}
        <motion.div
          {...fadeUp(0.18)}
          className='home-hero-visual relative mx-auto w-full max-w-155 lg:ml-auto'
        >
          {/* Soft Image Glow */}
          <div className='home-hero-glow absolute -inset-4 -z-10 rounded-[2.4rem] bg-primary/12 blur-2xl sm:-inset-6' />

          {/* Floating decorative elements */}
          <div
            aria-hidden='true'
            className='hero-float-slow absolute -top-5 -left-5 hidden size-16 items-center justify-center rounded-2xl border border-primary/15 bg-card/90 text-primary shadow-lg shadow-primary/10 backdrop-blur-sm sm:flex'
          >
            <Droplets className='size-7' strokeWidth={1.6} />
          </div>
          <div
            aria-hidden='true'
            className='hero-float-slower absolute -right-4 -bottom-5 hidden size-20 rounded-full border border-secondary/20 bg-secondary/10 backdrop-blur-sm sm:block'
          />

          <div className='relative rounded-[1.75rem] border border-border/70 bg-card/70 p-2 shadow-2xl shadow-primary/10 backdrop-blur-sm sm:rounded-[2.25rem] sm:p-2.5'>
            <div className='relative aspect-5/4 overflow-hidden rounded-[1.35rem] bg-muted sm:aspect-[1.12/1] sm:rounded-[1.8rem]'>
              <Image
                src='/images/blood-donation-photo.jpg'
                alt={t('imageAlt')}
                fill
                priority
                sizes='(max-width: 640px) 100vw, (max-width: 1024px) 90vw, 52vw'
                className='home-hero-image object-cover object-[72%_center]'
              />
              <div
                aria-hidden='true'
                className='pointer-events-none absolute inset-0 bg-linear-to-t from-foreground/15 via-transparent to-transparent'
              />
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  )
}
