import type { ReactNode } from 'react'

import { DashboardProvider } from '@/features/dashboards/components/dashboard-context'
import { DashboardShell } from '@/features/dashboards/components/dashboard-shell'

export default function DashboardLayout({
  children,
}: {
  children: ReactNode
}) {
  return (
    <DashboardProvider>
      <DashboardShell>{children}</DashboardShell>
    </DashboardProvider>
  )
}
