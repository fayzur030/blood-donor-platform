'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Droplet, House, LayoutDashboard, LogOut, User, UserPlus, Users } from 'lucide-react'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { RoktoBondhuLogo } from '@/components/shared/rokto-bondhu-logo'
import { cn } from '@/lib/utils'
import { NAV_LINKS, isActivePath } from './nav-config'

const ICONS = {
  '/': House,
  '/donation-requests': Droplet,
  '/search': Users,
} as const

type MobileMenuProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  isAuthenticated: boolean
  userName: string
  onLogout?: () => void
}

export function MobileMenu({
  open,
  onOpenChange,
  isAuthenticated,
  userName,
  onLogout,
}: MobileMenuProps) {
  const pathname = usePathname()

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side='right' className='w-[85vw] max-w-sm p-0'>
        <SheetHeader className='border-b border-border/60 px-5 py-4 pr-12'>
          <SheetTitle className='flex items-center'>
            <RoktoBondhuLogo showTagline={false} iconSize={34} />
          </SheetTitle>
        </SheetHeader>

        <div className='flex min-h-0 flex-1 flex-col px-5 py-5'>
          <nav aria-label='Mobile primary' className='flex flex-col gap-1'>
            {NAV_LINKS.map(({ href, label }) => {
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
                  <span>{label}</span>
                </Link>
              )
            })}
          </nav>

          <div className='mt-auto border-t border-border/60 pt-4'>
            {isAuthenticated ? (
              <div className='flex flex-col gap-1'>
                <p className='px-1 pb-2 font-heading text-xs font-medium text-muted-foreground'>
                  Signed in as {userName}
                </p>
                <Link
                  href='/profile'
                  onClick={() => onOpenChange(false)}
                  className='flex items-center gap-3 rounded-md px-3 py-2.5 font-heading text-sm font-medium text-foreground/85 transition-colors hover:bg-muted hover:text-primary'
                >
                  <User className='size-[18px]' aria-hidden='true' />
                  Profile
                </Link>
                <Link
                  href='/dashboard'
                  onClick={() => onOpenChange(false)}
                  className='flex items-center gap-3 rounded-md px-3 py-2.5 font-heading text-sm font-medium text-foreground/85 transition-colors hover:bg-muted hover:text-primary'
                >
                  <LayoutDashboard className='size-[18px]' aria-hidden='true' />
                  Dashboard
                </Link>
                <button
                  type='button'
                  onClick={() => {
                    onOpenChange(false)
                    onLogout?.()
                  }}
                  className='flex items-center gap-3 rounded-md px-3 py-2.5 text-left font-heading text-sm font-medium text-destructive transition-colors hover:bg-destructive/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
                >
                  <LogOut className='size-[18px]' aria-hidden='true' />
                  Logout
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
                  Login
                </Button>
                <Button
                  nativeButton={false}
                  render={<Link href='/register' onClick={() => onOpenChange(false)} />}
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
  )
}
