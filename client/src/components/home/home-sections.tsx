import Link from 'next/link'
import { ArrowRight, Search, UserRoundPlus } from 'lucide-react'

import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const FEATURED_LINKS = [
  {
    title: 'Find a blood donor',
    description: 'Search active donor profiles by blood group and location.',
    href: '/search',
    label: 'Search donors',
    icon: Search,
  },
  {
    title: 'Browse blood requests',
    description: 'See pending requests and the details people have shared.',
    href: '/donation-requests',
    label: 'View requests',
    icon: ArrowRight,
  },
  {
    title: 'Join the donor community',
    description: 'Create a donor account and make your profile searchable.',
    href: '/register',
    label: 'Become a donor',
    icon: UserRoundPlus,
  },
] as const

export function HomeSections() {
  return (
    <>
      <section
        aria-labelledby='featured-title'
        className='border-t border-border/60 bg-muted/20 py-14 sm:py-18 lg:py-22'
      >
        <div className='mx-auto w-full max-w-350 px-4 sm:px-6 lg:px-8'>
          <div className='home-reveal max-w-2xl'>
            <h2
              id='featured-title'
              className='font-heading text-2xl font-semibold tracking-tight text-foreground sm:text-3xl'
            >
              Featured
            </h2>
            <p className='mt-3 text-base leading-relaxed text-muted-foreground'>
              Find donors, browse current requests, or join the donor community.
            </p>
          </div>

          <div className='home-reveal-stagger mt-8 grid gap-4 md:grid-cols-3'>
            {FEATURED_LINKS.map(
              ({ title, description, href, label, icon: Icon }) => (
                <article
                  key={href}
                  className='home-reveal home-hover-lift flex h-full flex-col rounded-xl border border-border/80 bg-card p-5 sm:p-6'
                >
                  <span className='flex size-10 items-center justify-center rounded-lg bg-accent text-primary'>
                    <Icon className='size-5' aria-hidden='true' />
                  </span>
                  <h3 className='mt-5 font-heading text-lg font-semibold text-foreground'>
                    {title}
                  </h3>
                  <p className='mt-2 flex-1 text-sm leading-relaxed text-muted-foreground'>
                    {description}
                  </p>
                  <Link
                    href={href}
                    className={cn(
                      buttonVariants({ variant: 'ghost', size: 'sm' }),
                      'home-hover-button mt-4 -ml-2 w-fit gap-2 text-primary hover:text-primary'
                    )}
                  >
                    {label}
                    <ArrowRight className='size-3.5' aria-hidden='true' />
                  </Link>
                </article>
              )
            )}
          </div>
        </div>
      </section>
    </>
  )
}
