import type { Metadata } from 'next'
import type { ReactNode } from 'react'

import { resolveAppLocale } from '@/i18n/locales'
import { getPageMetadata } from '@/i18n/metadata'

interface CreateDonationRequestLayoutProps {
  children: ReactNode
  params: Promise<{ locale: string }>
}

export async function generateMetadata({
  params,
}: Pick<CreateDonationRequestLayoutProps, 'params'>): Promise<Metadata> {
  const { locale } = await params
  return getPageMetadata(resolveAppLocale(locale), 'createDonationRequest')
}

export default function CreateDonationRequestLayout({
  children,
}: CreateDonationRequestLayoutProps) {
  return children
}
