'use client'

import Link from 'next/link'
import { ChevronDown, LayoutDashboard, LogOut, User, UserPlus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/utils'

type AuthButtonsProps = {
  isAuthenticated: boolean
  userName: string
  onLogout?: () => void
  className?: string
  fullWidth?: boolean
}

export function AuthButtons({
  isAuthenticated,
  userName,
  onLogout,
  className,
  fullWidth = false,
}: AuthButtonsProps) {
  if (isAuthenticated) {
    return (
      <div className={cn('flex items-center gap-3', className)}>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                variant='outline'
                className={cn(
                  'h-10 rounded-md border-border bg-background px-4 font-heading text-sm font-medium text-primary shadow-none hover:bg-primary/5 hover:text-primary dark:bg-transparent',
                  fullWidth && 'w-full justify-center'
                )}
                aria-label='Open account menu'
              />
            }
          >
            <User className='size-4' aria-hidden='true' />
            <span className='max-w-40 truncate'>{userName}</span>
            <ChevronDown className='size-4 opacity-70' aria-hidden='true' />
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
      </div>
    )
  }

  return (
    <div className={cn('flex items-center gap-3', fullWidth && 'w-full', className)}>
      <Button
        variant='outline'
        nativeButton={false}
        render={<Link href='/login' />}
        className={cn(
          'h-10 min-w-24 rounded-md border-border bg-background px-5 font-heading text-sm font-medium text-primary shadow-none hover:bg-primary/5 hover:text-primary dark:bg-transparent',
          fullWidth && 'min-w-0 flex-1'
        )}
      >
        Login
      </Button>
      <Button
        nativeButton={false}
        render={<Link href='/register' />}
        className={cn(
          'h-10 min-w-31 rounded-md px-5 font-heading text-sm font-medium shadow-none',
          fullWidth && 'min-w-0 flex-1'
        )}
      >
        <UserPlus className='size-4' aria-hidden='true' />
        Register
      </Button>
    </div>
  )
}
