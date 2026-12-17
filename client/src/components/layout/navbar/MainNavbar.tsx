'use client'

import Image from 'next/image'
import Link from 'next/link'
import { Menu } from 'lucide-react'
import logoImage from '@/assets/BloodLink Donation Logo.png'
import { Button } from '@/components/ui/button'
import { DesktopNavLinks } from './DesktopNavLinks'
import { MobileMenu } from './MobileMenu'
import { AuthButtons } from './AuthButtons'
import { cn } from '@/lib/utils'

type MainNavbarProps = {
  isAuthenticated: boolean
  userName: string
  onLogout?: () => void
  mobileOpen: boolean
  onMobileOpenChange: (open: boolean) => void
  className?: string
}

export function MainNavbar({
  isAuthenticated,
  userName,
  onLogout,
  mobileOpen,
  onMobileOpenChange,
  className,
}: MainNavbarProps) {
  return (
    <div className={cn('border-b border-border/60 bg-background', className)}>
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

        <DesktopNavLinks />

        <div className='hidden items-center justify-self-end md:flex'>
          <AuthButtons
            isAuthenticated={isAuthenticated}
            userName={userName}
            onLogout={onLogout}
          />
        </div>

        <div className='flex items-center justify-self-end md:hidden'>
          <Button
            variant='outline'
            size='icon'
            className='size-10 rounded-md border-border bg-background'
            aria-label='Open menu'
            onClick={() => onMobileOpenChange(true)}
          >
            <Menu className='size-5' aria-hidden='true' />
          </Button>
          <MobileMenu open={mobileOpen} onOpenChange={onMobileOpenChange} />
        </div>
      </div>
    </div>
  )
}
