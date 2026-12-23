'use client'

import { useState, type ReactNode } from 'react'

import { useDashboard } from './dashboard-context'
import { DashboardSidebar } from './dashboard-sidebar'
import { DashboardTopbar } from './dashboard-topbar'

export function DashboardShell({ children }: { children: ReactNode }) {
  const { role } = useDashboard()
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  if (role === null) {
    return (
      <div className='flex min-h-screen items-center justify-center bg-background text-foreground'>
        {children}
      </div>
    )
  }

  return (
    <div className='flex h-screen w-full overflow-hidden bg-background text-foreground'>
      <a
        href='#main-content'
        className='sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground focus:shadow-lg focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2'
      >
        Skip to main content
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
          className='min-h-0 flex-1 overflow-y-auto focus:outline-none'
        >
          <div className='mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8'>
            {children}
          </div>
        </main>
      </div>
    </div>
  )
}
