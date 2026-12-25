import type { Metadata } from 'next'
import type { ReactNode } from 'react'

import { resolveAppLocale } from '@/i18n/locales'
import { getPageMetadata } from '@/i18n/metadata'

interface MyDonationRequestsLayoutProps {
  children: ReactNode
  params: Promise<{ locale: string }>
}

export async function generateMetadata({
  params,
}: Pick<MyDonationRequestsLayoutProps, 'params'>): Promise<Metadata> {
  const { locale } = await params
  return getPageMetadata(resolveAppLocale(locale), 'myDonationRequests')
}

export default function MyDonationRequestsLayout({
  children,
}: MyDonationRequestsLayoutProps) {
  return children
}
