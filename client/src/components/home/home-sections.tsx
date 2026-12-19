import Link from 'next/link'
import { ArrowRight, Mail, MapPin, Phone, Search, UserRoundPlus } from 'lucide-react'

import { RoktoBondhuBrand } from '@/features/auth/components/rokto-bondhu-brand'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import {
  CONTACT_EMAIL,
  CONTACT_EMAIL_HREF,
  CONTACT_PHONE,
  CONTACT_PHONE_HREF,
} from '@/components/layout/navbar/nav-config'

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
          <div className='max-w-2xl'>
            <h2 id='featured-title' className='font-heading text-2xl font-semibold tracking-tight text-foreground sm:text-3xl'>
              Featured
            </h2>
            <p className='mt-3 text-base leading-relaxed text-muted-foreground'>
              Find donors, browse current requests, or join the donor community.
            </p>
          </div>

          <div className='mt-8 grid gap-4 md:grid-cols-3'>
            {FEATURED_LINKS.map(({ title, description, href, label, icon: Icon }) => (
              <article key={href} className='flex h-full flex-col rounded-xl border border-border/80 bg-card p-5 sm:p-6'>
                <span className='flex size-10 items-center justify-center rounded-lg bg-accent text-primary'>
                  <Icon className='size-5' aria-hidden='true' />
                </span>
                <h3 className='mt-5 font-heading text-lg font-semibold text-foreground'>{title}</h3>
                <p className='mt-2 flex-1 text-sm leading-relaxed text-muted-foreground'>{description}</p>
                <Link
                  href={href}
                  className={cn(
                    buttonVariants({ variant: 'ghost', size: 'sm' }),
                    'mt-4 -ml-2 w-fit gap-2 text-primary hover:text-primary',
                  )}
                >
                  {label}
                  <ArrowRight className='size-3.5' aria-hidden='true' />
                </Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section
        aria-labelledby='contact-title'
        className='py-14 sm:py-18 lg:py-22'
      >
        <div className='mx-auto grid w-full max-w-350 gap-8 px-4 sm:px-6 lg:grid-cols-[1fr_auto] lg:items-center lg:px-8'>
          <div className='max-w-2xl'>
            <h2 id='contact-title' className='font-heading text-2xl font-semibold tracking-tight text-foreground sm:text-3xl'>
              Contact Us
            </h2>
            <p className='mt-3 text-base leading-relaxed text-muted-foreground'>
              Reach out using the contact details listed on our site.
            </p>
          </div>

          <div className='grid gap-3 sm:grid-cols-2'>
            <a
              href={CONTACT_PHONE_HREF}
              className='flex min-h-14 items-center gap-3 rounded-xl border border-border/80 bg-card px-4 py-3 text-sm font-medium text-foreground transition-colors hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
            >
              <Phone className='size-4 shrink-0 text-primary' aria-hidden='true' />
              <span>{CONTACT_PHONE}</span>
            </a>
            <a
              href={CONTACT_EMAIL_HREF}
              className='flex min-h-14 items-center gap-3 rounded-xl border border-border/80 bg-card px-4 py-3 text-sm font-medium text-foreground transition-colors hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
            >
              <Mail className='size-4 shrink-0 text-primary' aria-hidden='true' />
              <span className='break-all'>{CONTACT_EMAIL}</span>
            </a>
          </div>
        </div>
      </section>

      <footer className='border-t border-border/70 bg-muted/20'>
        <div className='mx-auto flex w-full max-w-350 flex-col gap-6 px-4 py-8 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8'>
          <Link href='/' aria-label='RoktoBondhu home' className='w-fit rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'>
            <RoktoBondhuBrand size='compact' />
          </Link>
          <nav aria-label='Footer' className='flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground'>
            <Link href='/' className='transition-colors hover:text-foreground'>Home</Link>
            <Link href='/search' className='transition-colors hover:text-foreground'>Find a Donor</Link>
            <Link href='/donation-requests' className='transition-colors hover:text-foreground'>Blood Donation Requests</Link>
          </nav>
          <p className='text-xs text-muted-foreground'>
            <MapPin className='mr-1 inline size-3.5' aria-hidden='true' />
            Connecting donors with people who need blood.
          </p>
        </div>
      </footer>
    </>
  )
}
