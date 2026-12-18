'use client'

import { useState, type ReactNode } from 'react'

import { Skeleton } from '@/components/ui/skeleton'
import { useDashboard } from './dashboard-context'
import { DashboardSidebar } from './dashboard-sidebar'
import { DashboardTopbar } from './dashboard-topbar'

export function DashboardShell({ children }: { children: ReactNode }) {
  const { role, isLoading } = useDashboard()
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  return (
    <div className='flex h-screen w-full overflow-hidden bg-background text-foreground'>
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

        <main className='min-h-0 flex-1 overflow-y-auto'>
          <div className='mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8'>
            {isLoading ? (
              <div className='space-y-6'>
                <Skeleton className='h-32 w-full rounded-xl' />
                <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4'>
                  <Skeleton className='h-32 rounded-xl' />
                  <Skeleton className='h-32 rounded-xl' />
                  <Skeleton className='h-32 rounded-xl' />
                  <Skeleton className='h-32 rounded-xl' />
                </div>
                <Skeleton className='h-64 w-full rounded-xl' />
              </div>
            ) : (
              children
            )}
          </div>
        </main>
      </div>
    </div>
  )
}
