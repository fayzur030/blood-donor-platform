import type { ReactNode } from 'react'

import { LanguageSwitcher } from '@/components/shared/language-switcher'

interface AuthLayoutProps {
  children: ReactNode
}

export default function AuthLayout({ children }: AuthLayoutProps) {
  return (
    <div className='flex min-h-svh flex-col bg-muted/40'>
      <header className='mx-auto flex w-full max-w-7xl items-center justify-end px-4 py-4 sm:px-6 lg:px-8'>
        <LanguageSwitcher />
      </header>
      <main className='flex flex-1 flex-col'>{children}</main>
    </div>
  )
}
