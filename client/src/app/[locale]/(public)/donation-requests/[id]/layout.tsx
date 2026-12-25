import type { Metadata } from 'next'
import type { ReactNode } from 'react'

import { resolveAppLocale } from '@/i18n/locales'
import { getPageMetadata } from '@/i18n/metadata'

interface DonationRequestDetailsLayoutProps {
  children: ReactNode
  params: Promise<{ locale: string; id: string }>
}

export async function generateMetadata({
  params,
}: Pick<DonationRequestDetailsLayoutProps, 'params'>): Promise<Metadata> {
  const { locale, id } = await params
  return getPageMetadata(
    resolveAppLocale(locale),
    'donationRequestDetails',
    `/donation-requests/${encodeURIComponent(id)}`
  )
}

export default function DonationRequestDetailsLayout({
  children,
}: DonationRequestDetailsLayoutProps) {
  return children
}
