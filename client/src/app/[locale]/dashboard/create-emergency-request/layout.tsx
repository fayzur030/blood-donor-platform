import type { Metadata } from 'next'
import type { ReactNode } from 'react'

import { resolveAppLocale } from '@/i18n/locales'
import { getPageMetadata } from '@/i18n/metadata'

interface CreateEmergencyRequestLayoutProps {
  children: ReactNode
  params: Promise<{ locale: string }>
}

export async function generateMetadata({
  params,
}: Pick<CreateEmergencyRequestLayoutProps, 'params'>): Promise<Metadata> {
  const { locale } = await params
  return getPageMetadata(resolveAppLocale(locale), 'createEmergencyRequest')
}

export default function CreateEmergencyRequestLayout({
  children,
}: CreateEmergencyRequestLayoutProps) {
  return children
}
