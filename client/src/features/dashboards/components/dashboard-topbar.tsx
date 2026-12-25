'use client'

import { Link, usePathname } from '@/i18n/navigation'
import { useTranslations } from 'next-intl'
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

type DashboardBreadcrumbKey =
  | 'home'
  | 'profile'
  | 'myDonationRequests'
  | 'createDonationRequest'
  | 'allDonationRequests'
  | 'allUsers'
  | 'funding'
  | 'fundingHistory'

const BREADCRUMB_KEYS: Record<string, DashboardBreadcrumbKey> = {
  '/dashboard': 'home',
  '/dashboard/profile': 'profile',
  '/dashboard/my-donation-requests': 'myDonationRequests',
  '/dashboard/create-donation-request': 'createDonationRequest',
  '/dashboard/all-blood-donation-request': 'allDonationRequests',
  '/dashboard/all-users': 'allUsers',
  '/dashboard/funding': 'funding',
  '/dashboard/funding-history': 'fundingHistory',
}

export function DashboardTopbar({
  onToggleDesktopSidebar,
  onOpenMobileSidebar,
}: DashboardTopbarProps) {
  const t = useTranslations('Dashboard')
  const tNav = useTranslations('Navigation')
  const pathname = usePathname()
  const { user, profile, role, isAuthenticated, handleLogout } = useDashboard()

  if (role === null) return null

  const roleMeta = ROLE_META[role]
  const roleLabel = t(`roles.${role}`)
  const breadcrumbKey = BREADCRUMB_KEYS[pathname]
  const currentTitle = breadcrumbKey
    ? t(breadcrumbKey)
    : (BREADCRUMB_LABELS[pathname] ?? t('title'))
  const dashboardHomePath = '/dashboard'
  const isSubPage = pathname !== dashboardHomePath
  const displayName = user?.name ?? t('shell.guestUser')
  const displayEmail = user?.email ?? t('shell.signInToSync')

  return (
    <header className='sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-border/80 bg-card/90 px-4 shadow-sm shadow-foreground/[0.02] backdrop-blur-xl sm:px-6 lg:px-8'>
      {/* Left: Sidebar Toggles & Breadcrumb Navigation */}
      <div className='flex min-w-0 items-center gap-3'>
        <Button
          type='button'
          variant='ghost'
          size='icon-sm'
          onClick={onOpenMobileSidebar}
          aria-label={t('shell.openNavMenu')}
          className='min-h-10 min-w-10 md:hidden'
        >
          <Menu className='size-5' aria-hidden='true' />
        </Button>

        <Button
          type='button'
          variant='ghost'
          size='icon-sm'
          onClick={onToggleDesktopSidebar}
          aria-label={t('shell.toggleSidebar')}
          className='hidden text-muted-foreground hover:text-foreground md:inline-flex'
        >
          <PanelLeft className='size-[18px]' aria-hidden='true' />
        </Button>

        <nav aria-label={t('shell.breadcrumb')} className='flex min-w-0 items-center gap-1.5 text-sm'>
          <Link
            href={dashboardHomePath}
            className='home-hover-button truncate rounded-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'
          >
            {t('title')}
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
                {t('shell.overview')}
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
          {roleLabel}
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
                aria-label={t('shell.notifications')}
                className='relative min-h-10 min-w-10 text-muted-foreground hover:text-foreground'
              />
            }
          >
            <Bell className='size-[18px]' aria-hidden='true' />
          </DropdownMenuTrigger>
          <DropdownMenuContent align='end' className='w-72 p-3'>
            <DropdownMenuGroup>
              <DropdownMenuLabel className='px-1 pb-2 text-sm font-semibold text-foreground'>
                {t('shell.notifications')}
              </DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <div className='py-6 text-center'>
              <p className='text-sm font-medium text-foreground'>
                {t('shell.noNotificationsTitle')}
              </p>
              <p className='mt-1 text-xs text-muted-foreground'>
                {t('shell.noNotificationsDescription')}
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
                aria-label={t('shell.openProfileMenu', { name: displayName })}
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
              {t('profile')}
            </DropdownMenuItem>
            <DropdownMenuItem render={<Link href='/' />}>
              <Home aria-hidden='true' />
              {t('shell.backToHome')}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            {isAuthenticated ? (
              <DropdownMenuItem variant='destructive' onClick={handleLogout}>
                <LogOut aria-hidden='true' />
                {tNav('logout')}
              </DropdownMenuItem>
            ) : (
              <DropdownMenuItem render={<Link href='/login' />}>
                <User aria-hidden='true' />
                {t('shell.signIn')}
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  )
}
