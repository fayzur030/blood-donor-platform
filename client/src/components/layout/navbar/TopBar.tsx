'use client'

import type { ComponentPropsWithoutRef } from 'react'
import { HeartPulse, Mail, Phone } from 'lucide-react'
import { LanguageDropdown } from './LanguageDropdown'
import { ThemeToggle } from './ThemeToggle'
import {
  CONTACT_EMAIL,
  CONTACT_EMAIL_HREF,
  CONTACT_PHONE,
  CONTACT_PHONE_HREF,
  type Language,
} from './nav-config'

const SOCIAL_LINK_CLASS =
  'transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70'

function FacebookIcon({ className }: ComponentPropsWithoutRef<'svg'>) {
  return (
    <svg
      viewBox='0 0 24 24'
      fill='currentColor'
      aria-hidden='true'
      className={className}
    >
      <path d='M22 12.06C22 6.5 17.52 2 12 2S2 6.5 2 12.06c0 5.02 3.66 9.18 8.44 9.94v-7.03H7.9v-2.91h2.54V9.85c0-2.52 1.49-3.92 3.78-3.92 1.1 0 2.24.2 2.24.2v2.47H15.2c-1.24 0-1.63.78-1.63 1.58v1.88h2.78l-.44 2.91h-2.34V20A10 10 0 0 0 22 12.06Z' />
    </svg>
  )
}

function XSocialIcon({ className }: ComponentPropsWithoutRef<'svg'>) {
  return (
    <svg
      viewBox='0 0 24 24'
      fill='currentColor'
      aria-hidden='true'
      className={className}
    >
      <path d='M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z' />
    </svg>
  )
}

function YouTubeIcon({ className }: ComponentPropsWithoutRef<'svg'>) {
  return (
    <svg
      viewBox='0 0 24 24'
      fill='currentColor'
      aria-hidden='true'
      className={className}
    >
      <path d='M23.5 6.2a3 3 0 0 0-2.11-2.13C19.55 3.56 12 3.56 12 3.56s-7.55 0-9.39.51A3 3 0 0 0 .5 6.2 31.2 31.2 0 0 0 0 12a31.2 31.2 0 0 0 .61 5.8 3 3 0 0 0 2.11 2.13c1.84.51 9.39.51 9.39.51s7.55 0 9.39-.51a3 3 0 0 0 2.11-2.13A31.2 31.2 0 0 0 24 12a31.2 31.2 0 0 0-.5-5.8ZM9.56 15.57V8.43L15.82 12l-6.26 3.57Z' />
    </svg>
  )
}

function LinkedInIcon({ className }: ComponentPropsWithoutRef<'svg'>) {
  return (
    <svg
      viewBox='0 0 24 24'
      fill='currentColor'
      aria-hidden='true'
      className={className}
    >
      <path d='M20.45 20.45h-3.55v-5.57c0-1.33-.03-3.04-1.85-3.04-1.86 0-2.14 1.45-2.14 2.94v5.67H9.36V9h3.41v1.56h.05c.47-.9 1.64-1.85 3.37-1.85 3.61 0 4.27 2.37 4.27 5.45v6.29ZM5.34 7.43a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12ZM3.56 20.45h3.56V9H3.56v11.45Z' />
    </svg>
  )
}

type TopBarProps = {
  language: Language
  onLanguageChange: (value: Language) => void
}

export function TopBar({ language, onLanguageChange }: TopBarProps) {
  return (
    <div className='bg-[linear-gradient(90deg,var(--brand-hemoglobin-700)_0%,var(--brand-hemoglobin-600)_48%,oklch(0.42_0.15_20)_100%)] text-white'>
      <div className='mx-auto max-w-350 flex min-h-11 w-full  items-center justify-between gap-x-4 gap-y-2 px-4 py-2 sm:px-6 lg:px-8'>
        <div className='flex min-w-0 items-center gap-x-5 gap-y-2 text-xs leading-5'>
          <p className='hidden items-center gap-2 whitespace-nowrap md:flex'>
            <HeartPulse
              className='size-3.5 shrink-0 text-white/90'
              aria-hidden='true'
            />
            <span className='font-medium text-white/95'>
              Donate Blood, Save Lives
            </span>
          </p>
          <span
            className='hidden h-4 w-px bg-white/20 md:block'
            aria-hidden='true'
          />
          <a
            href={CONTACT_PHONE_HREF}
            className='flex items-center gap-2 whitespace-nowrap text-white/90 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70'
          >
            <Phone className='size-3.5 shrink-0' aria-hidden='true' />
            <span>{CONTACT_PHONE}</span>
          </a>
          <span
            className='hidden h-4 w-px bg-white/20 lg:block'
            aria-hidden='true'
          />
          <a
            href={CONTACT_EMAIL_HREF}
            className='hidden items-center gap-2 whitespace-nowrap text-white/90 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 lg:flex'
          >
            <Mail className='size-3.5 shrink-0' aria-hidden='true' />
            <span>{CONTACT_EMAIL}</span>
          </a>
        </div>

        <div className='flex items-center gap-x-3 gap-y-2 text-xs leading-5 sm:gap-x-4'>
          <div
            className='hidden items-center gap-3 text-white/90 md:flex'
            aria-label='Social media'
          >
            <a
              href='https://www.facebook.com'
              aria-label='Facebook'
              className={SOCIAL_LINK_CLASS}
              target='_blank'
              rel='noreferrer noopener'
            >
              <FacebookIcon className='size-3.5' />
            </a>
            <a
              href='https://x.com'
              aria-label='X'
              className={SOCIAL_LINK_CLASS}
              target='_blank'
              rel='noreferrer noopener'
            >
              <XSocialIcon className='size-3.5' />
            </a>
            <a
              href='https://www.youtube.com'
              aria-label='YouTube'
              className={SOCIAL_LINK_CLASS}
              target='_blank'
              rel='noreferrer noopener'
            >
              <YouTubeIcon className='size-3.5' />
            </a>
            <a
              href='https://www.linkedin.com'
              aria-label='LinkedIn'
              className={SOCIAL_LINK_CLASS}
              target='_blank'
              rel='noreferrer noopener'
            >
              <LinkedInIcon className='size-3.5' />
            </a>
          </div>
          <span
            className='hidden h-4 w-px bg-white/20 md:block'
            aria-hidden='true'
          />
          <ThemeToggle />
          <span className='h-4 w-px bg-white/20' aria-hidden='true' />
          <LanguageDropdown value={language} onChange={onLanguageChange} />
        </div>
      </div>
    </div>
  )
}
