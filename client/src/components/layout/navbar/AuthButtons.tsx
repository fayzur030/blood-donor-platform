'use client'

import { useTranslations } from 'next-intl'

import { Link } from '@/i18n/navigation'
import { LayoutDashboard, LogOut, User, UserPlus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { cn } from '@/lib/utils'

type AuthButtonsProps = {
  isAuthenticated: boolean
  isLoading: boolean
  userName: string
  userEmail: string
  avatarUrl?: string
  onLogout?: () => void
  className?: string
  fullWidth?: boolean
}

export function AuthButtons({
  isAuthenticated,
  isLoading,
  userName,
  userEmail,
  avatarUrl,
  onLogout,
  className,
  fullWidth = false,
}: AuthButtonsProps) {
  const t = useTranslations('Navigation')

  if (isLoading)
    return <div className={cn('h-10 w-24', className)} aria-hidden='true' />

  if (isAuthenticated) {
    return (
      <div className={cn('flex items-center gap-3 ', className)}>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                variant='ghost'
                className='size-11 rounded-full p-0'
                aria-label={t('accountMenu', { name: userName })}
              />
            }
          >
            <Avatar size='lg' className={`border-2 border-red-400`}>
              <AvatarImage src={avatarUrl} alt='' />
              <AvatarFallback>
                <User className='size-5' aria-hidden='true' />
              </AvatarFallback>
            </Avatar>
          </DropdownMenuTrigger>
          <DropdownMenuContent align='end' className='w-64'>
            <DropdownMenuGroup>
              <DropdownMenuLabel className='flex items-center gap-3 p-2 font-normal'>
                <Avatar size='lg' className='shrink-0'>
                  <AvatarImage src={avatarUrl} alt='' />
                  <AvatarFallback>
                    <User className='size-5' aria-hidden='true' />
                  </AvatarFallback>
                </Avatar>
                <span className='flex min-w-0 flex-col'>
                  <span className='truncate text-sm font-medium text-foreground'>
                    {userName}
                  </span>
                  <span className='truncate text-xs text-muted-foreground'>
                    {userEmail}
                  </span>
                </span>
              </DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem render={<Link href='/dashboard' />}>
              <LayoutDashboard aria-hidden='true' />
              {t('dashboard')}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant='destructive' onClick={onLogout}>
              <LogOut aria-hidden='true' />
              {t('logout')}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    )
  }

  return (
    <div
      className={cn(
        'flex items-center gap-3',
        fullWidth && 'w-full',
        className
      )}
    >
      <Button
        variant='outline'
        nativeButton={false}
        render={<Link href='/login' />}
        className={cn(
          'h-10 min-w-24 rounded-md border-border bg-background px-5 font-heading text-sm font-medium text-primary shadow-none hover:bg-primary/5 hover:text-primary dark:bg-transparent',
          fullWidth && 'min-w-0 flex-1'
        )}
      >
        {t('login')}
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
        {t('register')}
      </Button>
    </div>
  )
}
