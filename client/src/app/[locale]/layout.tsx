import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import { hasLocale, NextIntlClientProvider } from 'next-intl'
import { getMessages } from 'next-intl/server'
import { notFound } from 'next/navigation'

import { ThemeProvider } from '@/components/theme-provider'
import { API_BASE_URL } from '@/config/env'
import { ChatbotWidget } from '@/features/chatbot/components/chatbot-widget'
import { resolveAppLocale } from '@/i18n/locales'
import { getRootMetadata } from '@/i18n/metadata'
import { routing } from '@/i18n/routing'
import { geistMono, geistSans } from '@/lib/fonts'
import { Toaster } from 'sonner'
import '../globals.css'

interface LocaleLayoutProps {
  children: ReactNode
  params: Promise<{ locale: string }>
}

export async function generateMetadata({
  params,
}: Pick<LocaleLayoutProps, 'params'>): Promise<Metadata> {
  const { locale } = await params
  return getRootMetadata(resolveAppLocale(locale))
}

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }))
}

export default async function LocaleLayout({
  children,
  params,
}: LocaleLayoutProps) {
  const { locale } = await params

  if (!hasLocale(routing.locales, locale)) {
    notFound()
  }

  const messages = await getMessages()

  return (
    <html
      lang={locale}
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body data-api-url={API_BASE_URL} className='min-h-full flex flex-col'>
        <NextIntlClientProvider locale={locale} messages={messages}>
          <ThemeProvider>
            {children}
            <ChatbotWidget />
            <Toaster position='top-right' richColors />
          </ThemeProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  )
}
