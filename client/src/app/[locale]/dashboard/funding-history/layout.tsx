import type { Metadata } from 'next'
import type { ReactNode } from 'react'

import { resolveAppLocale } from '@/i18n/locales'
import { getPageMetadata } from '@/i18n/metadata'

interface FundingHistoryLayoutProps {
  children: ReactNode
  params: Promise<{ locale: string }>
}

export async function generateMetadata({
  params,
}: Pick<FundingHistoryLayoutProps, 'params'>): Promise<Metadata> {
  const { locale } = await params
  return getPageMetadata(resolveAppLocale(locale), 'fundingHistory')
}

export default function FundingHistoryLayout({
  children,
}: FundingHistoryLayoutProps) {
  return children
}
