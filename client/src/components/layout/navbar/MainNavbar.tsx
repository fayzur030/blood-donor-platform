'use client'

import { useTranslations } from 'next-intl'

import { Link } from '@/i18n/navigation'
import { Menu } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { DesktopNavLinks } from './DesktopNavLinks'
import { MobileMenu } from './MobileMenu'
import { AuthButtons } from './AuthButtons'
import { cn } from '@/lib/utils'
import { RoktoBondhuBrand } from '@/features/auth/components/rokto-bondhu-brand'

type MainNavbarProps = {
  isAuthenticated: boolean

  isLoading: boolean
  userName: string
  userEmail: string
  avatarUrl?: string
  onLogout?: () => void
  mobileOpen: boolean
  onMobileOpenChange: (open: boolean) => void
  className?: string
}

export function MainNavbar({
  isAuthenticated,
  isLoading,
  userName,
  userEmail,
  avatarUrl,
  onLogout,
  mobileOpen,
  onMobileOpenChange,
  className,
}: MainNavbarProps) {
  const t = useTranslations('Navigation')
  const tBrand = useTranslations('Common.brand')

  return (
    <div
      className={cn(
        'border-b border-border/60 bg-background shadow-[0_2px_8px_rgba(0,0,0,0.04)]',
        className
      )}
    >
      <div className='mx-auto max-w-350 grid min-h-18 w-full  grid-cols-[auto_1fr_auto] items-center gap-4 px-4 pr-0 py-3 sm:px-6 lg:px-8'>
        <Link
          href='/'
          className='flex min-w-0 items-center justify-self-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background'
          aria-label={tBrand('homeAria')}
        >
          <RoktoBondhuBrand size='compact' />
        </Link>

        <DesktopNavLinks />

        <div className='hidden items-center justify-self-end lg:flex'>
          <AuthButtons
            isAuthenticated={isAuthenticated}
            isLoading={isLoading}
            userName={userName}
            userEmail={userEmail}
            avatarUrl={avatarUrl}
            onLogout={onLogout}
          />
        </div>

        <div className='flex items-center justify-self-end pl-2 sm:pl-3 lg:hidden'>
          <Button
            variant='outline'
            size='icon'
            className='size-10 rounded-md border-border bg-background'
            aria-label={t('openMenu')}
            onClick={() => onMobileOpenChange(true)}
          >
            <Menu className='size-5' aria-hidden='true' />
          </Button>
          <MobileMenu
            open={mobileOpen}
            onOpenChange={onMobileOpenChange}
            isAuthenticated={isAuthenticated}
            isLoading={isLoading}
            userName={userName}
            avatarUrl={avatarUrl}
            onLogout={onLogout}
          />
        </div>
      </div>
    </div>
  )
}
