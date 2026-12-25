'use client'

import { useTranslations } from 'next-intl'

import { Link, usePathname } from '@/i18n/navigation'
import { Droplet, House, LayoutDashboard, LogOut, Siren, User, UserPlus, Users } from 'lucide-react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { LanguageSwitcher } from '@/components/shared/language-switcher'
import { RoktoBondhuBrand } from '@/features/auth/components/rokto-bondhu-brand'
import { cn } from '@/lib/utils'
import { NAV_LINKS, isActivePath } from './nav-config'

const ICONS = {
  '/': House,
  '/donation-requests': Droplet,
  '/emergency-requests': Siren,
  '/search': Users,
} as const

type MobileMenuProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  isAuthenticated: boolean
  isLoading: boolean
  userName: string
  avatarUrl?: string
  onLogout?: () => void
}

export function MobileMenu({
  open,
  onOpenChange,
  isAuthenticated,
  isLoading,
  userName,
  avatarUrl,
  onLogout,
}: MobileMenuProps) {
  const pathname = usePathname()
  const t = useTranslations('Navigation')

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side='right' className='w-[85vw] max-w-sm p-0'>
        <SheetHeader className='border-b border-border/60 px-5 py-4 pr-12'>
          <SheetTitle className='flex items-center'>
            <RoktoBondhuBrand size='compact' />
          </SheetTitle>
        </SheetHeader>

        <div className='flex min-h-0 flex-1 flex-col overflow-y-auto px-5 py-5'>
          <nav aria-label={t('mobilePrimary')} className='flex flex-col gap-1'>
            {NAV_LINKS.map(({ href, labelKey }) => {
              const active = isActivePath(pathname, href)
              const Icon = ICONS[href]
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? 'page' : undefined}
                  onClick={() => onOpenChange(false)}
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
                  <span>{t(labelKey)}</span>
                </Link>
              )
            })}
          </nav>

          <div className='mt-auto space-y-4 border-t border-border/60 pt-4'>
            <LanguageSwitcher
              className='w-full'
              onLocaleChange={() => onOpenChange(false)}
            />

            {isLoading ? null : isAuthenticated ? (
              <div className='flex flex-col gap-1'>
                <div className='flex items-center gap-3 px-1 pb-2'>
                  <Avatar size='lg'>
                    <AvatarImage src={avatarUrl} alt='' />
                    <AvatarFallback><User className='size-5' aria-hidden='true' /></AvatarFallback>
                  </Avatar>
                  <span className='truncate font-heading text-sm font-medium text-foreground'>{userName}</span>
                </div>
                <Link
                  href='/dashboard'
                  onClick={() => onOpenChange(false)}
                  className='flex items-center gap-3 rounded-md px-3 py-2.5 font-heading text-sm font-medium text-foreground/85 transition-colors hover:bg-muted hover:text-primary'
                >
                  <LayoutDashboard className='size-[18px]' aria-hidden='true' />
                  {t('dashboard')}
                </Link>
                <button
                  type='button'
                  onClick={() => {
                    onOpenChange(false)
                    onLogout?.()
                  }}
                  className='flex cursor-pointer items-center gap-3 rounded-md px-3 py-2.5 text-left font-heading text-sm font-medium text-destructive transition-colors hover:bg-destructive/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
                >
                  <LogOut className='size-[18px]' aria-hidden='true' />
                  {t('logout')}
                </button>
              </div>
            ) : (
              <div className='grid grid-cols-2 gap-3'>
                <Button
                  variant='outline'
                  nativeButton={false}
                  render={<Link href='/login' onClick={() => onOpenChange(false)} />}
                  className='h-10 w-full rounded-md border-border bg-background font-heading font-medium text-primary hover:bg-primary/5 hover:text-primary dark:bg-transparent'
                >
                  {t('login')}
                </Button>
                <Button
                  nativeButton={false}
                  render={<Link href='/register' onClick={() => onOpenChange(false)} />}
                  className='h-10 w-full rounded-md font-heading font-medium shadow-none'
                >
                  <UserPlus className='size-4' aria-hidden='true' />
                  {t('register')}
                </Button>
              </div>
            )}
          </div>
        </div>
      </SheetContent>
    </Sheet>
  )
}
