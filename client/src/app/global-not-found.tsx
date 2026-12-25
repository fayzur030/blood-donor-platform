import type { Metadata } from 'next'
import { headers } from 'next/headers'

import { ClientIntlProvider } from '@/components/shared/intl-client-provider'
import { ThemeProvider } from '@/components/theme-provider'
import { APP_TIME_ZONE } from '@/i18n/format'
import { resolveAppLocale } from '@/i18n/locales'
import { getMessagesForLocale } from '@/i18n/messages'
import { createAppTranslator } from '@/i18n/translate'
import { geistMono, geistSans } from '@/lib/fonts'

import { NotFoundContent } from './[locale]/not-found-content'
import './globals.css'

const LOCALE_HEADER = 'x-next-intl-locale'

async function getNotFoundLocale() {
  const requestHeaders = await headers()
  return resolveAppLocale(requestHeaders.get(LOCALE_HEADER))
}

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getNotFoundLocale()
  const t = createAppTranslator(locale)

  return {
    title: `${t('Metadata.notFound.title')} | RoktoBondhu`,
    description: t('Metadata.notFound.description'),
  }
}

export default async function GlobalNotFound() {
  const locale = await getNotFoundLocale()
  const messages = getMessagesForLocale(locale)

  return (
    <html
      lang={locale}
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className='min-h-full flex flex-col'>
        <ClientIntlProvider
          locale={locale}
          messages={messages}
          timeZone={APP_TIME_ZONE}
        >
          <ThemeProvider>
            <NotFoundContent />
          </ThemeProvider>
        </ClientIntlProvider>
      </body>
    </html>
  )
}
