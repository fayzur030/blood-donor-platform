'use client'

import { Link, usePathname } from '@/i18n/navigation'
import { Home, PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import { useTranslations } from 'next-intl'

import { RoktoBondhuLogo } from '@/components/shared/rokto-bondhu-logo'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { cn } from '@/lib/utils'
import { DASHBOARD_NAV_BY_ROLE, ROLE_META } from '../nav-config'
import type { DashboardRole } from '@/types/user'

interface DashboardSidebarProps {
  role: DashboardRole
  collapsed: boolean
  onToggleCollapse: () => void
  mobileOpen: boolean
  onMobileOpenChange: (open: boolean) => void
}

type DashboardNavLabelKey =
  | 'home'
  | 'emergencyRequests'
  | 'reports'
  | 'myDonationRequests'
  | 'createNormalRequest'
  | 'createEmergencyRequest'
  | 'allDonationRequests'
  | 'allUsers'
  | 'funding'
  | 'fundingHistory'
  | 'profile'

const NAV_LABEL_KEYS: Record<string, DashboardNavLabelKey> = {
  'dashboard-home': 'home',
  'emergency-requests': 'emergencyRequests',
  reports: 'reports',
  'my-donation-requests': 'myDonationRequests',
  'create-donation-request': 'createNormalRequest',
  'create-emergency-request': 'createEmergencyRequest',
  'all-blood-donation-request': 'allDonationRequests',
  'all-users': 'allUsers',
  funding: 'funding',
  'funding-history': 'fundingHistory',
  profile: 'profile',
}

function SidebarNavList({
  role,
  collapsed,
  onItemClick,
}: {
  role: DashboardRole
  collapsed: boolean
  onItemClick?: () => void
}) {
  const t = useTranslations('Dashboard')
  const pathname = usePathname()
  const navItems = DASHBOARD_NAV_BY_ROLE[role]
  const roleMeta = ROLE_META[role]

  return (
    <nav aria-label={t('shell.dashboardNavigation')} className='flex flex-col gap-1 px-3'>
      {navItems.map((item) => {
        const Icon = item.icon
        const labelKey = NAV_LABEL_KEYS[item.id]
        const label = labelKey ? t(labelKey) : item.label
        const isActive =
          item.id === 'dashboard-home'
            ? pathname === item.href
            : pathname === item.href || pathname.startsWith(`${item.href}/`)

        return (
          <div key={item.id} className='group/nav relative'>
            <Link
              href={item.href}
              onClick={onItemClick}
              aria-current={isActive ? 'page' : undefined}
              className={cn(
                'relative flex h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-[background-color,color,transform] duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sidebar-ring',
                collapsed && 'justify-center px-0',
                isActive
                  ? 'bg-sidebar-accent text-sidebar-accent-foreground shadow-sm shadow-primary/5'
                  : 'text-sidebar-foreground/80 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground'
              )}
            >
              {isActive && (
                <span
                  aria-hidden='true'
                  className={cn(
                    'absolute top-2 bottom-2 left-0 w-1 rounded-r-full',
                    roleMeta.railAccentClassName
                  )}
                />
              )}

              <Icon
                className={cn(
                  'size-[18px] shrink-0',
                  isActive
                    ? 'text-sidebar-primary'
                    : 'text-muted-foreground group-hover/nav:text-sidebar-foreground'
                )}
                strokeWidth={1.75}
                aria-hidden='true'
              />

              {!collapsed && <span className='truncate'>{label}</span>}
            </Link>

            {collapsed && (
              <span
                role='tooltip'
                className='pointer-events-none absolute top-1/2 left-full z-50 ml-3 -translate-y-1/2 rounded-md border border-border bg-popover px-2.5 py-1.5 text-xs font-medium whitespace-nowrap text-popover-foreground opacity-0 shadow-md transition-opacity duration-150 group-hover/nav:opacity-100 group-focus-within/nav:opacity-100'
              >
                {label}
              </span>
            )}
          </div>
        )
      })}
    </nav>
  )
}

export function DashboardSidebar({
  role,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onMobileOpenChange,
}: DashboardSidebarProps) {
  const t = useTranslations('Dashboard')
  const roleMeta = ROLE_META[role]
  const roleLabel = t(`roles.${role}`)

  return (
    <>
      {/* Desktop & Tablet Collapsible Sidebar */}
      <aside
        className={cn(
          'hidden h-screen shrink-0 flex-col overflow-hidden border-r border-sidebar-border/80 bg-sidebar text-sidebar-foreground shadow-[8px_0_32px_-30px_var(--foreground)] transition-[width] duration-300 ease-in-out md:flex',
          collapsed ? 'w-[76px]' : 'w-[264px]'
        )}
      >
        <div
          className={cn(
            'flex h-16 shrink-0 items-center border-b border-sidebar-border/80 bg-sidebar/95 px-4',
            collapsed ? 'justify-center px-2' : 'justify-between'
          )}
        >
          <Link
            href='/'
            aria-label={t('shell.goHomeAria')}
            className='flex min-w-0 items-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sidebar-ring'
          >
            {collapsed ? (
              <span className='flex size-9 items-center justify-center rounded-xl bg-primary font-heading text-sm font-bold text-primary-foreground'>
                RB
              </span>
            ) : (
              <RoktoBondhuLogo
                iconSize={34}
                showTagline={false}
                className='gap-2.5 [&_span.font-heading]:text-lg'
              />
            )}
          </Link>

          {!collapsed && (
            <Button
              type='button'
              variant='ghost'
              size='icon-sm'
              onClick={onToggleCollapse}
              aria-label={t('shell.collapseSidebar')}
              className='text-muted-foreground hover:text-foreground'
            >
              <PanelLeftClose className='size-4' aria-hidden='true' />
            </Button>
          )}
        </div>

        <div className='flex min-h-0 flex-1 flex-col justify-between overflow-hidden py-5'>
          <div>
            {collapsed && (
              <div className='mb-3 flex justify-center px-3'>
                <Button
                  type='button'
                  variant='ghost'
                  size='icon-sm'
                  onClick={onToggleCollapse}
                  aria-label={t('shell.expandSidebar')}
                  className='text-muted-foreground hover:text-foreground'
                >
                  <PanelLeftOpen className='size-4' aria-hidden='true' />
                </Button>
              </div>
            )}

            {!collapsed && (
              <div className='mb-3 flex items-center justify-between px-4'>
                <span className='text-xs font-medium text-muted-foreground'>
                  {t('shell.workspace')}
                </span>
                <Badge
                  variant='outline'
                  className={cn(
                    'rounded-full px-2.5 py-0.5 text-xs',
                    roleMeta.badgeClassName
                  )}
                >
                  {roleLabel}
                </Badge>
              </div>
            )}

            <SidebarNavList role={role} collapsed={collapsed} />
          </div>

          <div className='px-3 pt-4'>
            <Separator className='mb-3 bg-sidebar-border' />
            <div className='group/nav relative'>
              <Link
                href='/'
                className={cn(
                  'flex h-10 items-center gap-3 rounded-lg px-3 text-sm text-sidebar-foreground/80 transition-colors hover:bg-sidebar-accent/60 hover:text-sidebar-foreground',
                  collapsed && 'justify-center px-0'
                )}
              >
                <Home
                  className='size-[18px] shrink-0 text-muted-foreground'
                  aria-hidden='true'
                />
                {!collapsed && <span>{t('shell.backToWebsite')}</span>}
              </Link>
              {collapsed && (
                <span
                  role='tooltip'
                  className='pointer-events-none absolute top-1/2 left-full z-50 ml-3 -translate-y-1/2 rounded-md border border-border bg-popover px-2.5 py-1.5 text-xs font-medium whitespace-nowrap text-popover-foreground opacity-0 shadow-md transition-opacity duration-150 group-hover/nav:opacity-100'
                >
                  {t('shell.backToWebsite')}
                </span>
              )}
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer Sidebar */}
      <Sheet open={mobileOpen} onOpenChange={onMobileOpenChange}>
        <SheetContent
          side='left'
          className='w-[min(86vw,300px)] bg-sidebar p-0 text-sidebar-foreground shadow-2xl sm:max-w-[300px]'
        >
          <SheetHeader className='flex h-16 flex-row items-center justify-between border-b border-sidebar-border px-4'>
            <SheetTitle className='flex items-center'>
              <RoktoBondhuLogo
                iconSize={34}
                showTagline={false}
                className='gap-2.5 [&_span.font-heading]:text-lg'
              />
            </SheetTitle>
          </SheetHeader>

          <div className='flex min-h-0 flex-1 flex-col justify-between overflow-hidden py-5'>
            <div>
              <div className='mb-3 flex items-center justify-between px-4'>
                <span className='text-xs font-medium text-muted-foreground'>
                  {t('shell.workspace')}
                </span>
                <Badge
                  variant='outline'
                  className={cn(
                    'rounded-full px-2.5 py-0.5 text-xs',
                    roleMeta.badgeClassName
                  )}
                >
                  {roleLabel}
                </Badge>
              </div>

              <SidebarNavList
                role={role}
                collapsed={false}
                onItemClick={() => onMobileOpenChange(false)}
              />
            </div>

            <div className='px-3 pt-4'>
              <Separator className='mb-3 bg-sidebar-border' />
              <Link
                href='/'
                onClick={() => onMobileOpenChange(false)}
                className='flex h-10 items-center gap-3 rounded-lg px-3 text-sm text-sidebar-foreground/80 transition-colors hover:bg-sidebar-accent/60 hover:text-sidebar-foreground'
              >
                <Home
                  className='size-[18px] shrink-0 text-muted-foreground'
                  aria-hidden='true'
                />
                <span>{t('shell.backToWebsite')}</span>
              </Link>
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </>
  )
}
