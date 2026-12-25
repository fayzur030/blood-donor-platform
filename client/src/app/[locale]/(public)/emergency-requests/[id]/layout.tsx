import type { Metadata } from 'next'
import type { ReactNode } from 'react'

import { resolveAppLocale } from '@/i18n/locales'
import { getPageMetadata } from '@/i18n/metadata'

interface EmergencyRequestDetailsLayoutProps {
  children: ReactNode
  params: Promise<{ locale: string; id: string }>
}

export async function generateMetadata({
  params,
}: Pick<EmergencyRequestDetailsLayoutProps, 'params'>): Promise<Metadata> {
  const { locale, id } = await params
  return getPageMetadata(
    resolveAppLocale(locale),
    'emergencyRequestDetails',
    `/emergency-requests/${encodeURIComponent(id)}`
  )
}

export default function EmergencyRequestDetailsLayout({
  children,
}: EmergencyRequestDetailsLayoutProps) {
  return children
}
