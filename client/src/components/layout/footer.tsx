import Link from 'next/link'
import { HeartHandshake, Mail, Phone } from 'lucide-react'
import type { ComponentPropsWithoutRef } from 'react'

import { buttonVariants } from '@/components/ui/button'
import { HomepageMotion } from '@/components/home/homepage-motion'
import { cn } from '@/lib/utils'
import {
  CONTACT_EMAIL,
  CONTACT_EMAIL_HREF,
  CONTACT_PHONE,
  CONTACT_PHONE_HREF,
} from '@/components/layout/navbar/nav-config'

type FooterLink = {
  label: string
  href: string
}

/**
 * Footer links only point at pages or homepage sections that exist today.
 *
 * Notes for later phases:
 * - There is no `/about`, `/privacy`, or `/terms` page yet, so those links are
 *   intentionally left out.
 * - "How It Works" is left out because that homepage section is not rendered
 *   at the moment. Add `{ label: 'How It Works', href: '/#how-it-works' }`
 *   once it is back on the home page.
 */
const QUICK_LINKS: readonly FooterLink[] = [
  { label: 'Home', href: '/' },
  { label: 'Find a Donor', href: '/search' },
  { label: 'Blood Requests', href: '/donation-requests' },
]

const USEFUL_LINKS: readonly FooterLink[] = [
  { label: 'Why Donate Blood?', href: '/#why-donate-blood' },
  { label: 'Who Can Donate Blood?', href: '/#who-can-donate' },
  { label: 'Blood Donation Myths', href: '/#common-misconceptions' },
]

const GET_INVOLVED_LINKS: readonly FooterLink[] = [
  { label: 'Become a Donor', href: '/register' },
  // Requires an account; the dashboard layout redirects visitors to /login.
  { label: 'Give Fund', href: '/dashboard/funding' },
]

/**
 * Same destinations as the social icons in the top bar. Update these once the
 * platform has real social profiles.
 */
const SOCIAL_LINKS = [
  { label: 'Facebook', href: 'https://www.facebook.com', icon: FacebookIcon },
  { label: 'X', href: 'https://x.com', icon: XSocialIcon },
  { label: 'YouTube', href: 'https://www.youtube.com', icon: YouTubeIcon },
  { label: 'LinkedIn', href: 'https://www.linkedin.com', icon: LinkedInIcon },
] as const

const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--brand-ink-900)]'

function isExternalHref(href: string): boolean {
  return /^(https?:|mailto:|tel:)/.test(href)
}

export function Footer() {
  return (
    <HomepageMotion revealSelector='.footer-reveal'>
    <footer className='relative bg-[var(--brand-ink-900)] text-white'>
      {/* Subtle brand separator */}
      <div
        aria-hidden='true'
        className='h-px w-full bg-linear-to-r from-transparent via-[var(--brand-hemoglobin-500)] to-transparent'
      />

      <div className='mx-auto w-full max-w-350 px-4 py-12 sm:px-6 sm:py-14 lg:px-8 lg:py-16'>
        <div className='grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-[1.35fr_repeat(4,minmax(0,1fr))] lg:gap-8'>
          {/* Brand */}
          <div className='footer-reveal min-w-0'>
            <Link
              href='/'
              aria-label='RoktoBondhu — Home'
              className={cn('inline-flex items-center gap-3', FOCUS_RING)}
            >
              <span
                aria-hidden='true'
                className='flex size-11 shrink-0 items-center justify-center rounded-xl bg-[var(--brand-hemoglobin-600)] text-white'
              >
                <svg
                  viewBox='0 0 24 24'
                  fill='none'
                  className='size-6'
                >
                  <path
                    d='M12 2.2C12 2.2 5 9.9 5 14.4a7 7 0 1 0 14 0C19 9.9 12 2.2 12 2.2Z'
                    fill='currentColor'
                  />
                  <path
                    d='M12 17.6c-1.85-1.6-3.05-2.75-3.05-4.2a1.75 1.75 0 0 1 3.05-1 1.75 1.75 0 0 1 3.05 1c0 1.45-1.2 2.6-3.05 4.2Z'
                    className='fill-[var(--brand-hemoglobin-600)]'
                  />
                </svg>
              </span>
              <span className='min-w-0'>
                <span className='block font-heading text-2xl font-bold leading-none tracking-[-0.02em] text-white'>
                  Rokto
                  <span className='text-[var(--brand-hemoglobin-500)]'>
                    Bondhu
                  </span>
                </span>
                <span className='mt-1 block text-xs text-white/60'>
                  Give Blood. Save Lives.
                </span>
              </span>
            </Link>

            <p className='mt-4 max-w-sm text-body-sm text-pretty text-white/70'>
              Connecting blood donors with people in need. Together, we can
              make every donation count and save lives.
            </p>

            <ul aria-label='Social media' className='mt-5 flex items-center gap-2.5'>
              {SOCIAL_LINKS.map(({ label, href, icon: Icon }) => (
                <li key={label}>
                  <a
                    href={href}
                    aria-label={label}
                    target='_blank'
                    rel='noreferrer noopener'
                    className={cn(
                      'home-hover-lift inline-flex size-11 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white/80 hover:border-white/30 hover:bg-white/10 hover:text-white',
                      FOCUS_RING
                    )}
                  >
                    <Icon className='size-4' />
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <FooterColumn title='Quick Links' links={QUICK_LINKS} />
          <FooterColumn title='Helpful Resources' links={USEFUL_LINKS} />
          <FooterColumn title='Get Involved' links={GET_INVOLVED_LINKS} />

          <section aria-labelledby='footer-contact-title' className='footer-reveal min-w-0'>
            <h2 id='footer-contact-title' className='font-heading text-base font-semibold text-white'>
              Contact
            </h2>
            <ul className='mt-4 flex flex-col gap-2'>
              <li>
                <a
                  href={CONTACT_EMAIL_HREF}
                  className={cn(
                    'home-hover-button inline-flex min-h-10 max-w-full items-center gap-2 rounded-sm text-body-sm text-white/70 hover:text-white',
                    FOCUS_RING
                  )}
                >
                  <Mail className='size-4 shrink-0' aria-hidden='true' />
                  <span className='break-all'>{CONTACT_EMAIL}</span>
                </a>
              </li>
              <li>
                <a
                  href={CONTACT_PHONE_HREF}
                  className={cn(
                    'home-hover-button inline-flex min-h-10 items-center gap-2 rounded-sm text-body-sm text-white/70 hover:text-white',
                    FOCUS_RING
                  )}
                >
                  <Phone className='size-4 shrink-0' aria-hidden='true' />
                  <span>{CONTACT_PHONE}</span>
                </a>
              </li>
            </ul>
          </section>
        </div>

        {/* Call to action */}
        <aside className='footer-reveal mt-10 rounded-2xl border border-white/10 bg-white/[0.04] p-6 transition-colors duration-200 hover:border-white/15 hover:bg-white/[0.06] sm:p-8 lg:mt-12 lg:flex lg:items-center lg:justify-between lg:gap-10'>
          <div className='max-w-2xl'>
            <h2 className='font-heading text-h3 font-semibold text-balance text-white'>
              Be Someone’s Reason to Smile.
            </h2>
            <p className='mt-2 text-body text-pretty text-white/70'>
              Your small act of kindness can make a big difference. Join
              RoktoBondhu and help save lives.
            </p>
          </div>

          <Link
            href='/register'
            className={cn(
              buttonVariants({ size: 'lg' }),
              'mt-6 h-12 w-fit shrink-0 gap-2 rounded-md px-6 text-base font-semibold shadow-none lg:mt-0',
              FOCUS_RING
            )}
          >
            <HeartHandshake className='size-5' aria-hidden='true' />
            Become a Donor
          </Link>
        </aside>

        {/* Bottom bar */}
        <div className='footer-reveal mt-10 flex flex-col gap-2 border-t border-white/10 pt-6 text-xs leading-5 text-white/60 sm:flex-row sm:items-center sm:justify-between'>
          <p>© 2026 RoktoBondhu. All rights reserved.</p>
          <p>Made with ❤️ to connect lives and save lives.</p>
        </div>
      </div>
    </footer>
    </HomepageMotion>
  )
}

function FooterColumn({
  title,
  links,
  className,
}: {
  title: string
  links: readonly FooterLink[]
  className?: string
}) {
  return (
    <nav aria-label={title} className={cn('footer-reveal min-w-0', className)}>
      <h2 className='font-heading text-base font-semibold text-white'>
        {title}
      </h2>
      <ul className='mt-4 flex flex-col gap-2.5'>
        {links.map((link) => (
          <li key={link.label}>
            <FooterLinkItem link={link} />
          </li>
        ))}
      </ul>
    </nav>
  )
}

function FooterLinkItem({ link }: { link: FooterLink }) {
  const className = cn(
    'home-hover-button inline-flex min-h-10 items-center rounded-sm text-body-sm text-white/70 hover:text-white',
    FOCUS_RING
  )

  if (isExternalHref(link.href)) {
    return (
      <a href={link.href} className={className}>
        {link.label}
      </a>
    )
  }

  return (
    <Link href={link.href} className={className}>
      {link.label}
    </Link>
  )
}

/* Social brand marks — Lucide no longer ships brand icons, so we mirror the
   inline SVGs already used by the top bar. */

function FacebookIcon({ className }: ComponentPropsWithoutRef<'svg'>) {
  return (
    <svg viewBox='0 0 24 24' fill='currentColor' aria-hidden='true' className={className}>
      <path d='M22 12.06C22 6.5 17.52 2 12 2S2 6.5 2 12.06c0 5.02 3.66 9.18 8.44 9.94v-7.03H7.9v-2.91h2.54V9.85c0-2.52 1.49-3.92 3.78-3.92 1.1 0 2.24.2 2.24.2v2.47H15.2c-1.24 0-1.63.78-1.63 1.58v1.88h2.78l-.44 2.91h-2.34V20A10 10 0 0 0 22 12.06Z' />
    </svg>
  )
}

function XSocialIcon({ className }: ComponentPropsWithoutRef<'svg'>) {
  return (
    <svg viewBox='0 0 24 24' fill='currentColor' aria-hidden='true' className={className}>
      <path d='M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z' />
    </svg>
  )
}

function YouTubeIcon({ className }: ComponentPropsWithoutRef<'svg'>) {
  return (
    <svg viewBox='0 0 24 24' fill='currentColor' aria-hidden='true' className={className}>
      <path d='M23.5 6.2a3 3 0 0 0-2.11-2.13C19.55 3.56 12 3.56 12 3.56s-7.55 0-9.39.51A3 3 0 0 0 .5 6.2 31.2 31.2 0 0 0 0 12a31.2 31.2 0 0 0 .61 5.8 3 3 0 0 0 2.11 2.13c1.84.51 9.39.51 9.39.51s7.55 0 9.39-.51a3 3 0 0 0 2.11-2.13A31.2 31.2 0 0 0 24 12a31.2 31.2 0 0 0-.5-5.8ZM9.56 15.57V8.43L15.82 12l-6.26 3.57Z' />
    </svg>
  )
}

function LinkedInIcon({ className }: ComponentPropsWithoutRef<'svg'>) {
  return (
    <svg viewBox='0 0 24 24' fill='currentColor' aria-hidden='true' className={className}>
      <path d='M20.45 20.45h-3.55v-5.57c0-1.33-.03-3.04-1.85-3.04-1.86 0-2.14 1.45-2.14 2.94v5.67H9.36V9h3.41v1.56h.05c.47-.9 1.64-1.85 3.37-1.85 3.61 0 4.27 2.37 4.27 5.45v6.29ZM5.34 7.43a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12ZM3.56 20.45h3.56V9H3.56v11.45Z' />
    </svg>
  )
}
