import type { Metadata } from 'next'
import type { ReactNode } from 'react'

import { DashboardProvider } from '@/features/dashboards/components/dashboard-context'
import { DashboardShell } from '@/features/dashboards/components/dashboard-shell'
import { resolveAppLocale } from '@/i18n/locales'
import { getPageMetadata } from '@/i18n/metadata'

interface DashboardLayoutProps {
  children: ReactNode
  params: Promise<{ locale: string }>
}

export async function generateMetadata({
  params,
}: Pick<DashboardLayoutProps, 'params'>): Promise<Metadata> {
  const { locale } = await params
  return getPageMetadata(resolveAppLocale(locale), 'dashboard')
}

export default function DashboardLayout({
  children,
}: DashboardLayoutProps) {
  return (
    <DashboardProvider>
      <DashboardShell>{children}</DashboardShell>
    </DashboardProvider>
  )
}
