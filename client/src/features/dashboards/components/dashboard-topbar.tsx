'use client'

import { Link, usePathname } from '@/i18n/navigation'
import {
  Bell,
  ChevronRight,
  Home,
  LogOut,
  Menu,
  PanelLeft,
  User,
  UserCircle,
} from 'lucide-react'

import { ThemeSwitcher } from '@/components/theme-switcher'
import { LanguageSwitcher } from '@/components/shared/language-switcher'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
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
import { cn } from '@/lib/utils'
import { BREADCRUMB_LABELS, ROLE_META } from '../nav-config'
import { useDashboard } from './dashboard-context'

interface DashboardTopbarProps {
  onToggleDesktopSidebar: () => void
  onOpenMobileSidebar: () => void
}

export function DashboardTopbar({
  onToggleDesktopSidebar,
  onOpenMobileSidebar,
}: DashboardTopbarProps) {
  const pathname = usePathname()
  const { user, profile, role, isAuthenticated, handleLogout } = useDashboard()

  if (role === null) return null

  const roleMeta = ROLE_META[role]
  const currentTitle = BREADCRUMB_LABELS[pathname] ?? 'Dashboard'
  const dashboardHomePath = '/dashboard'
  const isSubPage = pathname !== dashboardHomePath
  const displayName = user?.name ?? 'Guest User'
  const displayEmail = user?.email ?? 'Sign in to sync your profile'

  return (
    <header className='sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-border/80 bg-card/90 px-4 shadow-sm shadow-foreground/[0.02] backdrop-blur-xl sm:px-6 lg:px-8'>
      {/* Left: Sidebar Toggles & Breadcrumb Navigation */}
      <div className='flex min-w-0 items-center gap-3'>
        <Button
          type='button'
          variant='ghost'
          size='icon-sm'
          onClick={onOpenMobileSidebar}
          aria-label='Open navigation menu'
          className='min-h-10 min-w-10 md:hidden'
        >
          <Menu className='size-5' aria-hidden='true' />
        </Button>

        <Button
          type='button'
          variant='ghost'
          size='icon-sm'
          onClick={onToggleDesktopSidebar}
          aria-label='Toggle sidebar'
          className='hidden text-muted-foreground hover:text-foreground md:inline-flex'
        >
          <PanelLeft className='size-[18px]' aria-hidden='true' />
        </Button>

        <nav aria-label='Breadcrumb' className='flex min-w-0 items-center gap-1.5 text-sm'>
          <Link
            href={dashboardHomePath}
            className='home-hover-button truncate rounded-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'
          >
            Dashboard
          </Link>
          {isSubPage && (
            <>
              <ChevronRight
                className='size-3.5 shrink-0 text-muted-foreground'
                aria-hidden='true'
              />
              <span className='truncate font-semibold text-foreground'>
                {currentTitle}
              </span>
            </>
          )}
          {!isSubPage && (
            <>
              <ChevronRight
                className='hidden size-3.5 shrink-0 text-muted-foreground sm:inline'
                aria-hidden='true'
              />
              <span className='hidden truncate font-semibold text-foreground sm:inline'>
                Overview
              </span>
            </>
          )}
        </nav>
      </div>

      {/* Right: Role Pill, Theme Toggle, Notifications & Profile Dropdown */}
      <div className='flex items-center gap-2 sm:gap-3'>
        <Badge
          variant='outline'
          className={cn(
            'hidden rounded-full px-2.5 py-0.5 text-xs font-medium lg:inline-flex',
            roleMeta.badgeClassName
          )}
        >
          {roleMeta.label}
        </Badge>

        <ThemeSwitcher />

        <LanguageSwitcher compact />

        {/* Notification Bell Dropdown */}
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                type='button'
                variant='ghost'
                size='icon-sm'
                aria-label='Notifications'
                className='relative min-h-10 min-w-10 text-muted-foreground hover:text-foreground'
              />
            }
          >
            <Bell className='size-[18px]' aria-hidden='true' />
          </DropdownMenuTrigger>
          <DropdownMenuContent align='end' className='w-72 p-3'>
            <DropdownMenuGroup>
              <DropdownMenuLabel className='px-1 pb-2 text-sm font-semibold text-foreground'>
                Notifications
              </DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <div className='py-6 text-center'>
              <p className='text-sm font-medium text-foreground'>
                You&apos;re all caught up
              </p>
              <p className='mt-1 text-xs text-muted-foreground'>
                No new donation alerts or status updates right now.
              </p>
            </div>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* User Profile Dropdown */}
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                type='button'
                variant='ghost'
                className='h-10 gap-2.5 rounded-full px-1.5 pr-2.5 hover:bg-muted/70'
                aria-label={`Open profile menu for ${displayName}`}
              />
            }
          >
            <Avatar size='sm' className='border border-primary/25'>
              <AvatarImage src={profile.avatar ?? undefined} alt='' />
              <AvatarFallback>
                <User className='size-4' aria-hidden='true' />
              </AvatarFallback>
            </Avatar>
            <span className='hidden max-w-[140px] truncate text-sm font-medium text-foreground lg:inline'>
              {displayName}
            </span>
          </DropdownMenuTrigger>

          <DropdownMenuContent align='end' className='w-64'>
            <DropdownMenuGroup>
              <DropdownMenuLabel className='flex items-center gap-3 p-2.5 font-normal'>
                <Avatar size='lg' className='shrink-0'>
                  <AvatarImage src={profile.avatar ?? undefined} alt='' />
                  <AvatarFallback>
                    <User className='size-5' aria-hidden='true' />
                  </AvatarFallback>
                </Avatar>
                <span className='flex min-w-0 flex-col'>
                  <span className='truncate text-sm font-semibold text-foreground'>
                    {displayName}
                  </span>
                  <span className='truncate text-xs text-muted-foreground'>
                    {displayEmail}
                  </span>
                </span>
              </DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem render={<Link href='/dashboard/profile' />}>
              <UserCircle aria-hidden='true' />
              Profile
            </DropdownMenuItem>
            <DropdownMenuItem render={<Link href='/' />}>
              <Home aria-hidden='true' />
              Back to Home
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            {isAuthenticated ? (
              <DropdownMenuItem variant='destructive' onClick={handleLogout}>
                <LogOut aria-hidden='true' />
                Logout
              </DropdownMenuItem>
            ) : (
              <DropdownMenuItem render={<Link href='/login' />}>
                <User aria-hidden='true' />
                Sign In
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  )
}
