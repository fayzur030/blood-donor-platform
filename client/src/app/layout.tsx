import type { Metadata } from 'next'
import { ThemeProvider } from '@/components/theme-provider'
import { API_BASE_URL } from '@/config/env'
import { barlow } from '@/lib/fonts'
import { Toaster } from 'sonner'
import './globals.css'

export const metadata: Metadata = {
  title: 'BloodBridge | Give Blood. Give Life.',
  description:
    'Connect with blood donors and support life-saving blood donation requests.',
}

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html
      lang='en'
      suppressHydrationWarning
      className={`${barlow.variable} h-full antialiased`}
    >
      <body data-api-url={API_BASE_URL} className='min-h-full flex flex-col'>
        <ThemeProvider>
          {children}
          <Toaster position='top-right' richColors />
        </ThemeProvider>
      </body>
    </html>
  )
}
