'use client'

import Image from 'next/image'
import logoImage from '@/assets/BloodLink Donation Logo.png'
import type { ComponentPropsWithoutRef } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'
import {
  ChevronDown,
  Droplet,
  Globe,
  HeartPulse,
  House,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  Phone,
  User,
  UserPlus,
  Users,
} from 'lucide-react'

import { ThemeSwitcher } from '@/components/theme-switcher'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { cn } from '@/lib/utils'

const CONTACT_PHONE = '+880 1712-345678'
const CONTACT_EMAIL = 'support@bloodbridge.org'
const CONTACT_PHONE_HREF = `tel:${CONTACT_PHONE.replace(/[^+\d]/g, '')}`
const CONTACT_EMAIL_HREF = `mailto:${CONTACT_EMAIL}`

const NAV_LINKS = [
  { href: '/', label: 'Home', icon: House },
  {
    href: '/donation-requests',
    label: 'Blood Donation Requests',
    icon: Droplet,
  },
  { href: '/search', label: 'Find a Donor', icon: Users },
] as const

const LANGUAGES = [
  { value: 'en', label: 'English' },
  { value: 'bn', label: 'Bangla' },
] as const

type Language = (typeof LANGUAGES)[number]['value']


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

function isActivePath(pathname: string, href: string) {
  if (href === '/') return pathname === '/'
  return pathname === href || pathname.startsWith(`${href}/`)
}

export type PublicNavbarProps = {
  className?: string
  /** When true, shows the account menu instead of Login/Register. */
  isAuthenticated?: boolean
  /** Display name used for the account menu label. */
  userName?: string
  /** Called when the user selects Logout. Auth logic is owned by the caller. */
  onLogout?: () => void
}

export function PublicNavbar({
  className,
  isAuthenticated = false,
  userName = 'Account',
  onLogout,
}: PublicNavbarProps) {
  const pathname = usePathname()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [language, setLanguage] = useState<Language>('en')

  const selectedLanguage =
    LANGUAGES.find((option) => option.value === language) ?? LANGUAGES[0]

  return (
    <header className={cn('w-full', className)}>
      <div className='w-full'>
        {/* Top information bar (hidden on mobile) */}
        <div className='hidden bg-[linear-gradient(90deg,var(--brand-hemoglobin-700)_0%,var(--brand-hemoglobin-600)_48%,oklch(0.42_0.15_20)_100%)] text-white md:block'>
          <div className='mx-auto flex min-h-11 w-full max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-2 sm:px-6 lg:px-8'>
            <div className='flex flex-wrap items-center gap-x-5 gap-y-2 text-xs leading-5'>
              <p className='flex items-center gap-2 whitespace-nowrap'>
                <HeartPulse
                  className='size-3.5 shrink-0 text-white/90'
                  aria-hidden='true'
                />
                <span className='font-medium text-white/95'>
                  Donate Blood, Save Lives
                </span>
              </p>
              <span
                className='hidden h-4 w-px bg-white/20 sm:block'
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
                className='flex items-center gap-2 whitespace-nowrap text-white/90 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70'
              >
                <Mail className='size-3.5 shrink-0' aria-hidden='true' />
                <span>{CONTACT_EMAIL}</span>
              </a>
            </div>

            <div className='flex flex-wrap items-center gap-x-4 gap-y-2 text-xs leading-5'>
              <div
                className='flex items-center gap-3 text-white/90'
                aria-label='Social media'
              >
                <a
                  href='https://www.facebook.com'
                  aria-label='Facebook'
                  className='transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70'
                  target='_blank'
                  rel='noreferrer noopener'
                >
                  <FacebookIcon className='size-3.5' />
                </a>
                <a
                  href='https://x.com'
                  aria-label='X'
                  className='transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70'
                  target='_blank'
                  rel='noreferrer noopener'
                >
                  <XSocialIcon className='size-3.5' />
                </a>
                <a
                  href='https://www.youtube.com'
                  aria-label='YouTube'
                  className='transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70'
                  target='_blank'
                  rel='noreferrer noopener'
                >
                  <YouTubeIcon className='size-3.5' />
                </a>
                <a
                  href='https://www.linkedin.com'
                  aria-label='LinkedIn'
                  className='transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70'
                  target='_blank'
                  rel='noreferrer noopener'
                >
                  <LinkedInIcon className='size-3.5' />
                </a>
              </div>

              <span
                className='hidden h-4 w-px bg-white/20 sm:block'
                aria-hidden='true'
              />

              <DropdownMenu>
                <DropdownMenuTrigger
                  className='flex items-center gap-1.5 whitespace-nowrap text-white/90 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70'
                  aria-label={'Selected language: ' + selectedLanguage.label}
                >
                  <Globe className='size-3.5 shrink-0' aria-hidden='true' />
                  <span>{selectedLanguage.label}</span>
                  <ChevronDown
                    className='size-3.5 shrink-0 opacity-90'
                    aria-hidden='true'
                  />
                </DropdownMenuTrigger>
                <DropdownMenuContent align='end' className='min-w-32'>
                  <DropdownMenuRadioGroup
                    value={language}
                    onValueChange={(value) => {
                    const next = LANGUAGES.find((option) => option.value === value)
                    if (next) setLanguage(next.value)
                  }}
                  >
                    {LANGUAGES.map((option) => (
                      <DropdownMenuRadioItem
                        key={option.value}
                        value={option.value}
                      >
                        {option.label}
                      </DropdownMenuRadioItem>
                    ))}
                  </DropdownMenuRadioGroup>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </div>

        {/* Main navigation bar */}
        <div className='border-b border-border/60 bg-background'>
          <div className='mx-auto grid min-h-18 w-full max-w-7xl grid-cols-[auto_1fr_auto] items-center gap-4 px-4 py-3 sm:px-6 lg:px-8'>
            <Link
              href='/'
              className='flex min-w-0 items-center justify-self-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background'
              aria-label='BloodBridge home'
            >
              <Image
                src={logoImage}
                alt='BloodBridge'
                width={180}
                height={64}
                priority
                className='h-9 w-auto sm:h-10'
              />
            </Link>

            <nav
              aria-label='Primary'
              className='hidden items-center justify-center gap-1 justify-self-center md:flex lg:gap-2'
            >
              {NAV_LINKS.map(({ href, label, icon: Icon }) => {
                const active = isActivePath(pathname, href)
                return (
                  <Link
                    key={href}
                    href={href}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'group relative inline-flex items-center gap-2 px-3 py-2 font-heading text-sm font-medium transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
                      active
                        ? 'text-primary'
                        : 'text-foreground/80 hover:text-primary'
                    )}
                  >
                    <Icon
                      className={cn(
                        'size-[18px] shrink-0 transition-colors duration-200',
                        active
                          ? 'text-primary'
                          : 'text-muted-foreground group-hover:text-primary'
                      )}
                      aria-hidden='true'
                      strokeWidth={1.8}
                    />
                    <span className='whitespace-nowrap'>{label}</span>
                    <span
                      aria-hidden='true'
                      className={cn(
                        'absolute inset-x-3 -bottom-[14px] h-px bg-primary transition-all duration-200',
                        active
                          ? 'scale-x-100 opacity-100'
                          : 'scale-x-0 opacity-0 group-hover:scale-x-100 group-hover:opacity-60'
                      )}
                    />
                  </Link>
                )
              })}
            </nav>

            <div className='hidden items-center justify-self-end gap-3 md:flex'>
              <ThemeSwitcher />
              {isAuthenticated ? (
                <DropdownMenu>
                  <DropdownMenuTrigger
                    render={
                      <Button
                        variant='outline'
                        className='h-10 rounded-md border-border bg-background px-4 font-heading text-sm font-medium text-primary shadow-none hover:bg-primary/5 hover:text-primary dark:bg-transparent'
                        aria-label='Open account menu'
                      />
                    }
                  >
                    <User className='size-4' aria-hidden='true' />
                    <span className='max-w-[10rem] truncate'>{userName}</span>
                    <ChevronDown
                      className='size-4 opacity-70'
                      aria-hidden='true'
                    />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align='end' className='w-44'>
                    <DropdownMenuItem render={<Link href='/profile' />}>
                      <User aria-hidden='true' />
                      Profile
                    </DropdownMenuItem>
                    <DropdownMenuItem render={<Link href='/dashboard' />}>
                      <LayoutDashboard aria-hidden='true' />
                      Dashboard
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem variant='destructive' onClick={onLogout}>
                      <LogOut aria-hidden='true' />
                      Logout
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : (
                <>
                  <Button
                    variant='outline'
                    nativeButton={false}
                    render={<Link href='/login' />}
                    className='h-10 min-w-[96px] rounded-md border-border bg-background px-5 font-heading text-sm font-medium text-primary shadow-none hover:bg-primary/5 hover:text-primary dark:bg-transparent'
                  >
                    Login
                  </Button>
                  <Button
                    nativeButton={false}
                    render={<Link href='/register' />}
                    className='h-10 min-w-[124px] rounded-md px-5 font-heading text-sm font-medium shadow-none'
                  >
                    <UserPlus className='size-4' aria-hidden='true' />
                    Register
                  </Button>
                </>
              )}
            </div>

            <div className='flex items-center justify-self-end gap-2 md:hidden'>
              <ThemeSwitcher />
              <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
                <SheetTrigger
                  render={
                    <Button
                      variant='outline'
                      size='icon'
                      className='size-10 rounded-md border-border bg-background'
                      aria-label='Open menu'
                    />
                  }
                >
                  <Menu className='size-5' aria-hidden='true' />
                </SheetTrigger>
                <SheetContent side='right' className='w-[85vw] max-w-sm p-0'>
                  <SheetHeader className='border-b border-border/60 px-5 py-4 pr-12'>
                    <SheetTitle className='flex items-center'>
                      <Image
                        src={logoImage}
                        alt='BloodBridge'
                        width={160}
                        height={40}
                        className='h-8 w-auto'
                      />
                    </SheetTitle>
                  </SheetHeader>

                  <div className='flex flex-col gap-6 px-5 py-5'>
                    <nav
                      aria-label='Mobile primary'
                      className='flex flex-col gap-1'
                    >
                      {NAV_LINKS.map(({ href, label, icon: Icon }) => {
                        const active = isActivePath(pathname, href)
                        return (
                          <Link
                            key={href}
                            href={href}
                            aria-current={active ? 'page' : undefined}
                            onClick={() => setMobileOpen(false)}
                            className={cn(
                              'flex items-center gap-3 rounded-md px-3 py-2.5 font-heading text-sm font-medium transition-colors',
                              active
                                ? 'bg-primary/6 text-primary'
                                : 'text-foreground/85 hover:bg-muted hover:text-primary'
                            )}
                          >
                            <Icon
                              className='size-[18px] shrink-0'
                              aria-hidden='true'
                              strokeWidth={1.8}
                            />
                            <span>{label}</span>
                          </Link>
                        )
                      })}
                    </nav>

                    <div className='border-t border-border/60 pt-4'>
                      <p className='mb-2 px-1 font-heading text-xs font-medium text-muted-foreground'>
                        Language
                      </p>
                      <div className='grid grid-cols-2 gap-2'>
                        {LANGUAGES.map((option) => (
                          <button
                            key={option.value}
                            type='button'
                            onClick={() => setLanguage(option.value)}
                            className={cn(
                              'h-9 rounded-md border px-3 font-heading text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                              language === option.value
                                ? 'border-primary/40 bg-primary/6 text-primary'
                                : 'border-border bg-background text-foreground/80 hover:bg-muted'
                            )}
                            aria-pressed={language === option.value}
                          >
                            {option.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className='border-t border-border/60 pt-4'>
                      {isAuthenticated ? (
                        <div className='flex flex-col gap-1'>
                          <p className='px-1 pb-2 font-heading text-xs font-medium text-muted-foreground'>
                            Signed in as {userName}
                          </p>
                          <Link
                            href='/profile'
                            onClick={() => setMobileOpen(false)}
                            className='flex items-center gap-3 rounded-md px-3 py-2.5 font-heading text-sm font-medium text-foreground/85 transition-colors hover:bg-muted hover:text-primary'
                          >
                            <User className='size-[18px]' aria-hidden='true' />
                            Profile
                          </Link>
                          <Link
                            href='/dashboard'
                            onClick={() => setMobileOpen(false)}
                            className='flex items-center gap-3 rounded-md px-3 py-2.5 font-heading text-sm font-medium text-foreground/85 transition-colors hover:bg-muted hover:text-primary'
                          >
                            <LayoutDashboard
                              className='size-[18px]'
                              aria-hidden='true'
                            />
                            Dashboard
                          </Link>
                          <button
                            type='button'
                            onClick={() => {
                              setMobileOpen(false)
                              onLogout?.()
                            }}
                            className='flex items-center gap-3 rounded-md px-3 py-2.5 text-left font-heading text-sm font-medium text-destructive transition-colors hover:bg-destructive/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
                          >
                            <LogOut
                              className='size-[18px]'
                              aria-hidden='true'
                            />
                            Logout
                          </button>
                        </div>
                      ) : (
                        <div className='grid grid-cols-2 gap-3'>
                          <Button
                            variant='outline'
                            nativeButton={false}
                            render={
                              <Link
                                href='/login'
                                onClick={() => setMobileOpen(false)}
                              />
                            }
                            className='h-10 w-full rounded-md border-border bg-background font-heading font-medium text-primary hover:bg-primary/5 hover:text-primary dark:bg-transparent'
                          >
                            Login
                          </Button>
                          <Button
                            nativeButton={false}
                            render={
                              <Link
                                href='/register'
                                onClick={() => setMobileOpen(false)}
                              />
                            }
                            className='h-10 w-full rounded-md font-heading font-medium shadow-none'
                          >
                            <UserPlus className='size-4' aria-hidden='true' />
                            Register
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>
                </SheetContent>
              </Sheet>
            </div>
          </div>
        </div>
      </div>
    </header>
  )
}
