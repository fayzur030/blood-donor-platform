'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Mail,
  MapPin,
  Menu,
  Phone,
  User,
  UserCheck,
  UserPlus,
  XIcon,
} from 'lucide-react'
import { cn } from 'cn'

import { ThemeSwitcher } from '@/components/theme-switcher'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Separator } from '@/components/ui/separator'
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'

const NAV_LINKS = [
  { label: 'Home', href: '/' },
  { label: 'Search Donors', href: '/search' },
  { label: 'Donation Requests', href: '/donation-requests' },
  { label: 'Funding', href: '/funding' },
] as const

export interface PublicNavbarProps {
  isAuthenticated?: boolean
}

function BrandLogo({ compact = false }: { compact?: boolean }) {
  return (
    <Link
      href='/'
      className='inline-flex items-center gap-2.5 text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white'
    >
      <svg
        viewBox='0 0 48 44'
        fill='none'
        xmlns='http://www.w3.org/2000/svg'
        className={cn('shrink-0 text-white', compact ? 'h-7 w-8' : 'h-8 w-9')}
        aria-hidden='true'
      >
        <path
          d='M24 39.5C24 39.5 6 28.4 6 14.8C6 9.2 10.4 4.8 15.8 4.8C19.2 4.8 22.2 6.6 24 9.3C25.8 6.6 28.8 4.8 32.2 4.8C37.6 4.8 42 9.2 42 14.8C42 28.4 24 39.5 24 39.5Z'
          stroke='currentColor'
          strokeWidth='3.2'
          strokeLinecap='round'
          strokeLinejoin='round'
        />
        <path
          d='M15.5 21.5C17.8 19.2 21.2 19.2 23.5 21.5L24.5 22.5'
          stroke='currentColor'
          strokeWidth='2.6'
          strokeLinecap='round'
          strokeLinejoin='round'
        />
        <path
          d='M32.5 21.5C30.2 19.2 26.8 19.2 24.5 21.5L21 25'
          stroke='currentColor'
          strokeWidth='2.6'
          strokeLinecap='round'
          strokeLinejoin='round'
        />
        <path
          d='M17.5 26.5C19.6 28.4 22.8 29.2 25.8 28.2L30.5 26.5'
          stroke='currentColor'
          strokeWidth='2.6'
          strokeLinecap='round'
          strokeLinejoin='round'
        />
      </svg>

      <span
        className={cn(
          'whitespace-nowrap font-heading font-bold tracking-tight text-white',
          compact ? 'text-xl' : 'text-2xl'
        )}
      >
        Red Love
      </span>
    </Link>
  )
}

function AccountMenu() {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <button
            type='button'
            className='inline-flex h-7 items-center gap-1.5 rounded-[3px] bg-white px-3 font-heading text-xs font-semibold text-[#EB072C] shadow-xs transition-colors hover:bg-white/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white'
          />
        }
      >
        <User className='size-3.5' aria-hidden='true' />
        <span>Account</span>
        <ChevronDown className='size-3.5 opacity-80' aria-hidden='true' />
      </DropdownMenuTrigger>

      <DropdownMenuContent align='end' className='w-44'>
        <div className='px-2 py-1.5 text-sm font-semibold'>My Account</div>

        <DropdownMenuSeparator />

        <DropdownMenuItem render={<Link href='/dashboard/profile' />}>
          <UserCheck aria-hidden='true' />
          <span>Profile</span>
        </DropdownMenuItem>

        <DropdownMenuItem render={<Link href='/dashboard' />}>
          <LayoutDashboard aria-hidden='true' />
          <span>Dashboard</span>
        </DropdownMenuItem>

        <DropdownMenuSeparator />

        <DropdownMenuItem variant='destructive'>
          <LogOut aria-hidden='true' />
          <span>Logout</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function PublicNavbar({ isAuthenticated = false }: PublicNavbarProps) {
  const pathname = usePathname()
  const [mobileOpen, setMobileOpen] = useState(false)

  const isActive = (href: string) =>
    href === '/' ? pathname === '/' : pathname.startsWith(href)

  return (
    <header className='sticky top-0 z-40 w-full font-heading'>
      {/* Desktop Topbar */}
      <div className='hidden h-10 w-full lg:flex'>
        {/* Contact Information */}
        <div className='flex w-[62.5%] items-center justify-center gap-8 bg-[#2D3E50] px-6 text-xs font-medium text-white xl:gap-14'>
          <a
            href='tel:+8801751234567'
            className='inline-flex items-center gap-2 whitespace-nowrap text-white/95 transition-colors hover:text-white'
          >
            <Phone
              className='size-3.5 shrink-0 fill-white text-white'
              aria-hidden='true'
            />
            <span>+8801751234567</span>
          </a>

          <a
            href='mailto:contact@redlove.com'
            className='inline-flex items-center gap-2 whitespace-nowrap text-white/95 transition-colors hover:text-white'
          >
            <Mail className='size-3.5 shrink-0 text-white' aria-hidden='true' />
            <span>contact@redlove.com</span>
          </a>

          <span className='inline-flex items-center gap-2 whitespace-nowrap text-white/95'>
            <MapPin
              className='size-3.5 shrink-0 text-white'
              aria-hidden='true'
            />
            <span>Dhaka, Bangladesh</span>
          </span>
        </div>

        {/* Theme & Authentication */}
        <div className='flex w-[37.5%] items-center justify-center gap-3 bg-[#EB072C] px-6'>
          <ThemeSwitcher />

          <div className='h-5 w-px bg-white/30' />

          {isAuthenticated ? (
            <AccountMenu />
          ) : (
            <>
              <Link
                href='/register'
                className='inline-flex h-7 items-center gap-1.5 rounded-[3px] bg-white px-3.5 font-heading text-xs font-semibold text-[#EB072C] shadow-xs transition-colors hover:bg-white/90'
              >
                <UserPlus className='size-3.5' aria-hidden='true' />
                <span>Register</span>
              </Link>

              <Link
                href='/login'
                className='inline-flex h-7 items-center gap-1.5 rounded-[3px] bg-white px-3.5 font-heading text-xs font-semibold text-[#EB072C] shadow-xs transition-colors hover:bg-white/90'
              >
                <User className='size-3.5' aria-hidden='true' />
                <span>Login</span>
              </Link>
            </>
          )}
        </div>
      </div>

      {/* Main Navbar */}
      <div className='flex h-16 w-full border-b border-border/60 bg-white dark:bg-card lg:border-b-0'>
        {/* Left: Logo */}
        <div className='flex w-auto shrink-0 items-center justify-center bg-[#EB072C] px-5 sm:px-8 lg:w-[32%] lg:px-6'>
          <BrandLogo />
        </div>

        {/* Right: Desktop Navigation */}
        <div className='hidden flex-1 items-center justify-end bg-white pr-43 dark:bg-card lg:flex'>
          <nav
            aria-label='Main navigation'
            className='flex items-center justify-end gap-7 xl:gap-9'
          >
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'whitespace-nowrap font-heading text-[15px] font-medium transition-colors',
                  isActive(item.href)
                    ? 'text-[#EB072C]'
                    : 'text-[#1F2937] hover:text-[#EB072C] dark:text-zinc-100 dark:hover:text-[#EB072C]'
                )}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>

        {/* Mobile & Tablet Controls */}
        <div className='flex flex-1 items-center justify-end gap-2 bg-white px-4 dark:bg-card sm:px-6 lg:hidden'>
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger
              render={
                <Button
                  variant='ghost'
                  size='icon-lg'
                  aria-label='Open navigation menu'
                  className='text-[#1F2937] hover:bg-muted dark:text-zinc-100'
                />
              }
            >
              <Menu className='size-6' aria-hidden='true' />
            </SheetTrigger>

            <SheetContent
              side='right'
              showCloseButton={false}
              className='w-[85vw] max-w-sm p-0'
            >
              <SheetHeader className='relative bg-[#EB072C] p-5 pr-12 text-white'>
                <SheetTitle className='text-white'>
                  <BrandLogo compact />
                </SheetTitle>

                <SheetDescription className='text-xs text-white/85'>
                  Blood Donation Platform
                </SheetDescription>

                <SheetClose
                  render={
                    <Button
                      variant='ghost'
                      size='icon-sm'
                      className='absolute right-4 top-4 text-white hover:bg-white/15 hover:text-white'
                    />
                  }
                >
                  <XIcon aria-hidden='true' />
                  <span className='sr-only'>Close</span>
                </SheetClose>
              </SheetHeader>

              <div className='flex flex-1 flex-col justify-between gap-6 overflow-y-auto p-5'>
                {/* Mobile Navigation */}
                <nav
                  aria-label='Mobile navigation'
                  className='flex flex-col gap-1.5'
                >
                  {NAV_LINKS.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={cn(
                        'flex min-h-11 items-center rounded-md px-3.5 py-2.5 font-heading text-base font-medium transition-colors',
                        isActive(item.href)
                          ? 'bg-[#EB072C]/10 text-[#EB072C]'
                          : 'text-foreground hover:bg-muted'
                      )}
                    >
                      {item.label}
                    </Link>
                  ))}
                </nav>

                <div className='flex flex-col gap-4'>
                  <Separator />

                  {/* Mobile Authentication */}
                  {isAuthenticated ? (
                    <div className='flex flex-col gap-1.5'>
                      <p className='px-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground'>
                        Account
                      </p>

                      <Link
                        href='/dashboard/profile'
                        onClick={() => setMobileOpen(false)}
                        className='flex min-h-11 items-center gap-2.5 rounded-md px-3.5 py-2 text-sm font-medium text-foreground hover:bg-muted'
                      >
                        <UserCheck
                          className='size-4 text-muted-foreground'
                          aria-hidden='true'
                        />
                        <span>Profile</span>
                      </Link>

                      <Link
                        href='/dashboard'
                        onClick={() => setMobileOpen(false)}
                        className='flex min-h-11 items-center gap-2.5 rounded-md px-3.5 py-2 text-sm font-medium text-foreground hover:bg-muted'
                      >
                        <LayoutDashboard
                          className='size-4 text-muted-foreground'
                          aria-hidden='true'
                        />
                        <span>Dashboard</span>
                      </Link>

                      <button
                        type='button'
                        onClick={() => setMobileOpen(false)}
                        className='flex min-h-11 items-center gap-2.5 rounded-md px-3.5 py-2 text-left text-sm font-medium text-destructive hover:bg-destructive/10'
                      >
                        <LogOut className='size-4' aria-hidden='true' />
                        <span>Logout</span>
                      </button>
                    </div>
                  ) : (
                    <div className='grid grid-cols-2 gap-2.5'>
                      <Link
                        href='/register'
                        onClick={() => setMobileOpen(false)}
                        className='inline-flex min-h-11 items-center justify-center gap-1.5 rounded-md border border-[#EB072C] bg-white px-4 font-heading text-sm font-semibold text-[#EB072C] transition-colors hover:bg-[#EB072C]/5 dark:bg-transparent'
                      >
                        <UserPlus className='size-4' aria-hidden='true' />
                        <span>Register</span>
                      </Link>

                      <Link
                        href='/login'
                        onClick={() => setMobileOpen(false)}
                        className='inline-flex min-h-11 items-center justify-center gap-1.5 rounded-md bg-[#EB072C] px-4 font-heading text-sm font-semibold text-white transition-colors hover:bg-[#EB072C]/90'
                      >
                        <User className='size-4' aria-hidden='true' />
                        <span>Login</span>
                      </Link>
                    </div>
                  )}

                  <Separator />

                  {/* Mobile Theme Switcher */}
                  <div className='flex items-center justify-between px-1'>
                    <span className='font-heading text-sm font-medium text-foreground'>
                      Theme
                    </span>
                    <ThemeSwitcher />
                  </div>
                </div>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  )
}
