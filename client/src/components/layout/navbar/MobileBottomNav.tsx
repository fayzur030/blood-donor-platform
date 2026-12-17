'use client'

import Link from 'next/link'
import { UserPlus } from 'lucide-react'
import { Button } from '@/components/ui/button'

type MobileBottomNavProps = {
  isAuthenticated: boolean
  onLogout?: () => void
}

export function MobileBottomNav({ isAuthenticated, onLogout }: MobileBottomNavProps) {
  return (
    <div className='fixed inset-x-0 bottom-0 z-40 border-t border-border/60 bg-background/95 shadow-[0_-4px_16px_rgba(0,0,0,0.06)] backdrop-blur supports-[backdrop-filter]:bg-background/90 md:hidden'>
      <div className='mx-auto flex w-full max-w-7xl items-center gap-3 px-4 py-3 sm:px-6'>
        {isAuthenticated ? (
          <>
            <Button
              variant='outline'
              nativeButton={false}
              render={<Link href='/dashboard' />}
              className='h-10 min-w-0 flex-1 rounded-md border-border bg-background font-heading text-sm font-medium text-primary shadow-none hover:bg-primary/5 hover:text-primary dark:bg-transparent'
            >
              Dashboard
            </Button>
            <Button
              onClick={onLogout}
              className='h-10 min-w-0 flex-1 rounded-md font-heading text-sm font-medium shadow-none'
            >
              Logout
            </Button>
          </>
        ) : (
          <>
            <Button
              variant='outline'
              nativeButton={false}
              render={<Link href='/login' />}
              className='h-10 min-w-0 flex-1 rounded-md border-border bg-background font-heading text-sm font-medium text-primary shadow-none hover:bg-primary/5 hover:text-primary dark:bg-transparent'
            >
              Login
            </Button>
            <Button
              nativeButton={false}
              render={<Link href='/register' />}
              className='h-10 min-w-0 flex-1 rounded-md font-heading text-sm font-medium shadow-none'
            >
              <UserPlus className='size-4' aria-hidden='true' />
              Register
            </Button>
          </>
        )}
      </div>
      {/* safe area spacing for devices with home indicator */}
      <div className='h-[env(safe-area-inset-bottom)]' />
    </div>
  )
}
