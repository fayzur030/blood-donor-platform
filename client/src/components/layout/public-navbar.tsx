'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { API_BASE_URL } from '@/config/env'
import { authClient } from '@/lib/auth-client'
import { apiFetch } from '@/lib/api'
import { cn } from '@/lib/utils'
import { TopBar } from './navbar/TopBar'
import { MainNavbar } from './navbar/MainNavbar'
import type { Language } from './navbar/nav-config'

export type PublicNavbarProps = {
  className?: string
}

export function PublicNavbar({ className }: PublicNavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [language, setLanguage] = useState<Language>('en')
  const router = useRouter()
  const { data: session, isPending } = authClient.useSession()
  const userId = session?.user?.id
  const userName = session?.user?.name ?? 'Account'
  const userEmail = session?.user?.email ?? ''
  const [profileAvatar, setProfileAvatar] = useState<{
    userId: string
    url?: string
  }>()
  const avatarUrl = profileAvatar?.userId === userId ? profileAvatar?.url : undefined

  useEffect(() => {
    if (!userId) {
      return
    }

    const controller = new AbortController()
    const apiBase = API_BASE_URL.replace(/\/$/, '')
    apiFetch(`${apiBase}/users/profile`, {
      credentials: 'include',
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) return null
        return (await response.json()) as { data?: { avatar?: string } }
      })
      .then((result) => {
        if (!controller.signal.aborted) {
          setProfileAvatar({ userId, url: result?.data?.avatar })
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setProfileAvatar({ userId })
      })

    return () => controller.abort()
  }, [userId])

  const handleLogout = async () => {
    try {
      const result = await authClient.signOut()
      if (result.error) {
        toast.error('Unable to log out. Please try again.')
        return
      }
      toast.success('You have been logged out.')
      router.replace('/')
      router.refresh()
    } catch {
      toast.error('Unable to log out. Please try again.')
    }
  }

  return (
    <div className={cn('sticky top-0 z-50 w-full', className)}>
      <TopBar language={language} onLanguageChange={setLanguage} />
      <header className='w-full'>
        <MainNavbar
          isAuthenticated={Boolean(session)}
          isLoading={isPending}
          userName={userName}
          userEmail={userEmail}
          avatarUrl={avatarUrl}
          onLogout={handleLogout}
          mobileOpen={mobileOpen}
          onMobileOpenChange={setMobileOpen}
        />
      </header>
    </div>
  )
}
