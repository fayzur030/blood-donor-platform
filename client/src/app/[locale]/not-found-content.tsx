'use client'

import { Link } from '@/i18n/navigation'
import { useTranslations } from 'next-intl'
import { ArrowLeft, ArrowRight } from 'lucide-react'

import { Button } from '@/components/ui/button'

export function NotFoundContent() {
  const t = useTranslations('NotFound')

  return (
    <main className='not-found-page flex min-h-svh items-center justify-center overflow-hidden px-4 py-12 sm:px-8'>
      <span className='not-found-decoration not-found-decoration-one' aria-hidden='true' />
      <span className='not-found-decoration not-found-decoration-two' aria-hidden='true' />

      <section
        aria-labelledby='not-found-title'
        className='not-found-panel relative z-10 grid w-full max-w-5xl items-center gap-8 rounded-3xl border border-border/70 bg-card/90 p-6 shadow-[0_24px_80px_-50px_color-mix(in_oklab,var(--primary)_32%,transparent)] backdrop-blur-sm sm:p-10 lg:grid-cols-[1fr_0.95fr] lg:gap-4 lg:p-14'
      >
        <div className='not-found-copy text-center lg:text-left'>
          <p className='not-found-step not-found-step-one mb-3 text-sm font-semibold text-primary'>
            {t('eyebrow')}
          </p>
          <h1
            id='not-found-title'
            className='not-found-step not-found-step-two font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl'
          >
            {t('title')}
          </h1>
          <p className='not-found-step not-found-step-three mx-auto mt-4 max-w-md text-base leading-7 text-muted-foreground lg:mx-0'>
            {t('description')}
          </p>

          <div className='not-found-step not-found-step-four mt-8 flex flex-col justify-center gap-3 sm:flex-row lg:justify-start'>
            <Button
              render={<Link href='/' />}
              className='h-11 gap-2 px-5 transition-transform hover:-translate-y-0.5 active:translate-y-0'
            >
              <ArrowLeft className='size-4' aria-hidden='true' />
              {t('backHome')}
            </Button>
            <Button
              render={<Link href='/donation-requests' />}
              variant='outline'
              className='h-11 gap-2 px-5 transition-transform hover:-translate-y-0.5 active:translate-y-0'
            >
              {t('exploreRequests')}
              <ArrowRight className='size-4' aria-hidden='true' />
            </Button>
          </div>
        </div>

        <div
          className='not-found-art order-first mx-auto flex w-full max-w-md items-center justify-center lg:order-last'
          aria-hidden='true'
        >
          <div className='not-found-artwork relative flex aspect-square w-full max-w-[22rem] items-center justify-center'>
            <span className='not-found-ring not-found-ring-one' />
            <span className='not-found-ring not-found-ring-two' />
            <span className='not-found-number font-heading'>404</span>
            <svg
              className='not-found-drop absolute left-1/2 top-[17%] z-10 w-[4.5rem] drop-shadow-[0_12px_18px_color-mix(in_oklab,var(--primary)_28%,transparent)] sm:w-20'
              viewBox='0 0 100 120'
              fill='none'
            >
              <path
                d='M50 5C50 5 10 54 10 78a40 40 0 0 0 80 0C90 54 50 5 50 5Z'
                fill='var(--primary)'
              />
              <path
                d='M50 49v32M34 65h32'
                stroke='var(--primary-foreground)'
                strokeLinecap='round'
                strokeWidth='8'
              />
            </svg>
            <span className='not-found-spark not-found-spark-one' />
            <span className='not-found-spark not-found-spark-two' />
          </div>
        </div>
      </section>
    </main>
  )
}
