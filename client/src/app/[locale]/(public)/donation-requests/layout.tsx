import type { Metadata } from 'next'
import type { ReactNode } from 'react'

import { resolveAppLocale } from '@/i18n/locales'
import { getPageMetadata } from '@/i18n/metadata'

interface DonationRequestsLayoutProps {
  children: ReactNode
  params: Promise<{ locale: string }>
}

export async function generateMetadata({
  params,
}: Pick<DonationRequestsLayoutProps, 'params'>): Promise<Metadata> {
  const { locale } = await params
  return getPageMetadata(resolveAppLocale(locale), 'donationRequests')
}

export default function DonationRequestsLayout({
  children,
}: DonationRequestsLayoutProps) {
  return children
}
