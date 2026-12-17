import { PublicNavbar } from '@/components/layout/public-navbar'
import type { ReactNode } from 'react'

interface PublicLayoutProps {
  children: ReactNode
}

export default function PublicLayout({ children }: PublicLayoutProps) {
  return (
    <>
      <PublicNavbar />
      <main>{children}</main>
    </>
  )
}
