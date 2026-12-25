'use client'

import { useEffect, useState, type ReactNode } from 'react'

import { useTranslations } from 'next-intl'
import { useDashboard } from './dashboard-context'
import { DashboardSidebar } from './dashboard-sidebar'
import { DashboardTopbar } from './dashboard-topbar'
import { HomepageMotion } from '@/components/home/homepage-motion'
import { usePathname } from '@/i18n/navigation'

export function DashboardShell({ children }: { children: ReactNode }) {
  const t = useTranslations('Dashboard.shell')
  const { role } = useDashboard()
  const pathname = usePathname()
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  useEffect(() => {
    document.body.dataset.dashboardMobileNavOpen = String(mobileOpen)

    return () => {
      delete document.body.dataset.dashboardMobileNavOpen
    }
  }, [mobileOpen])

  if (role === null) {
    return (
      <div className='flex min-h-screen items-center justify-center bg-background text-foreground'>
        {children}
      </div>
    )
  }

  return (
    <div className='flex h-dvh min-h-[100dvh] w-full overflow-hidden bg-background text-foreground'>
      <a
        href='#main-content'
        className='sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground focus:shadow-lg focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2'
      >
        {t('skipToContent')}
      </a>
      <DashboardSidebar
        role={role}
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((prev) => !prev)}
        mobileOpen={mobileOpen}
        onMobileOpenChange={setMobileOpen}
      />

      <div className='flex min-h-0 min-w-0 flex-1 flex-col'>
        <DashboardTopbar
          onToggleDesktopSidebar={() => setCollapsed((prev) => !prev)}
          onOpenMobileSidebar={() => setMobileOpen(true)}
        />

        <main
          id='main-content'
          tabIndex={-1}
          className='min-h-0 flex-1 overflow-y-auto bg-muted/20 focus:outline-none'
        >
          <HomepageMotion
            revealSelector={
              ".dashboard-route-enter [data-slot='card'], .dashboard-route-enter [data-slot='table-row'], .dashboard-route-enter [class~='rounded-xl'][class~='border']:not([data-slot='card'])"
            }
          >
            <div
              key={pathname}
              className='dashboard-route-enter mx-auto min-h-full w-full max-w-[1440px] px-4 py-6 pb-24 sm:px-6 md:pb-6 lg:px-8 lg:py-8'
            >
              {children}
            </div>
          </HomepageMotion>
        </main>
      </div>
    </div>
  )
}
