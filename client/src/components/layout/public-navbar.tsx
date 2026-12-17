'use client'

import { useState } from 'react'
import { cn } from '@/lib/utils'
import { TopBar } from './navbar/TopBar'
import { MainNavbar } from './navbar/MainNavbar'
import { MobileBottomNav } from './navbar/MobileBottomNav'
import type { Language } from './navbar/nav-config'

export type PublicNavbarProps = {
  className?: string
  /** When true, shows the account menu instead of Login/Register. */
  isAuthenticated?: boolean
  /** Display name used for the account menu label. */
  userName?: string
  /** Called when the user selects Logout. Auth logic is owned by the caller. */
  onLogout?: () => void
}

export function PublicNavbar({
  className,
  isAuthenticated = false,
  userName = 'Account',
  onLogout,
}: PublicNavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [language, setLanguage] = useState<Language>('en')

  return (
    <header className={cn('w-full', className)}>
      <TopBar language={language} onLanguageChange={setLanguage} />
      <MainNavbar
        isAuthenticated={isAuthenticated}
        userName={userName}
        onLogout={onLogout}
        mobileOpen={mobileOpen}
        onMobileOpenChange={setMobileOpen}
      />
      <MobileBottomNav isAuthenticated={isAuthenticated} onLogout={onLogout} />
    </header>
  )
}
