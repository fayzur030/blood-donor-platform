import type { Metadata } from 'next'
import { ThemeProvider } from '@/components/theme-provider'
import { API_BASE_URL } from '@/config/env'
import { ChatbotWidget } from '@/features/chatbot/components/chatbot-widget'
import { geistMono, geistSans } from '@/lib/fonts'
import { Toaster } from 'sonner'
import './globals.css'

export const metadata: Metadata = {
  applicationName: 'RoktoBondhu',
  title: {
    default: 'RoktoBondhu',
    template: '%s | RoktoBondhu',
  },
  description:
    'RoktoBondhu helps people find blood donors and coordinate donation requests to support timely, life-saving care.',
  openGraph: {
    type: 'website',
    title: 'RoktoBondhu',
    description:
      'Find blood donors and coordinate donation requests with RoktoBondhu.',
    siteName: 'RoktoBondhu',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'RoktoBondhu',
    description:
      'Find blood donors and coordinate donation requests with RoktoBondhu.',
  },
}

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html
      lang='en'
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body data-api-url={API_BASE_URL} className='min-h-full flex flex-col'>
        <ThemeProvider>
          {children}
          <ChatbotWidget />
          <Toaster position='top-right' richColors />
        </ThemeProvider>
      </body>
    </html>
  )
}
