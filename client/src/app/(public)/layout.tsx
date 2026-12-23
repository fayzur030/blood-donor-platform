import { Footer } from '@/components/layout/footer'
import { PublicNavbar } from '@/components/layout/public-navbar'
import type { ReactNode } from 'react'

interface PublicLayoutProps {
  children: ReactNode
}

export default function PublicLayout({ children }: PublicLayoutProps) {
  return (
    <>
      <a
        href='#main-content'
        className='sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground focus:shadow-lg focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2'
      >
        Skip to main content
      </a>
      <PublicNavbar />
      <main id='main-content' tabIndex={-1} className='flex-1 focus:outline-none'>
        {children}
      </main>
      <Footer />
    </>
  )
}
