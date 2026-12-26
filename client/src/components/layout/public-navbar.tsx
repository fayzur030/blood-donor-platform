'use client'

import { useTranslations } from 'next-intl'

import { useEffect, useState } from 'react'
import { useRouter } from '@/i18n/navigation'
import { toast } from 'sonner'
import { getOwnProfile } from '@/features/dashboards/services/profile'
import { authClient } from '@/lib/auth-client'
import { cn } from '@/lib/utils'
import { TopBar } from './navbar/TopBar'
import { MainNavbar } from './navbar/MainNavbar'

export type PublicNavbarProps = {
  className?: string
}

export function PublicNavbar({ className }: PublicNavbarProps) {
  const t = useTranslations('Navigation')
  const [mobileOpen, setMobileOpen] = useState(false)
  const router = useRouter()
  const { data: session, isPending } = authClient.useSession()
  const userId = session?.user?.id
  const userName = session?.user?.name ?? t('accountFallback')
  const userEmail = session?.user?.email ?? ''
  const [profileAvatar, setProfileAvatar] = useState<{
    userId: string
    url?: string
  }>()
  const avatarUrl = profileAvatar?.userId === userId ? profileAvatar?.url : undefined

  useEffect(() => {
    document.body.dataset.publicMobileNavOpen = String(mobileOpen)

    return () => {
      delete document.body.dataset.publicMobileNavOpen
    }
  }, [mobileOpen])

  useEffect(() => {
    if (!userId) {
      return
    }

    const controller = new AbortController()
    getOwnProfile(controller.signal)
      .then((profile) => {
        if (!controller.signal.aborted) {
          setProfileAvatar({ userId, url: profile?.avatar ?? undefined })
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
        toast.error(t('logoutError'))
        return
      }
      toast.success(t('logoutSuccess'))
      router.replace('/')
      router.refresh()
    } catch {
      toast.error(t('logoutError'))
    }
  }

  return (
    <div className={cn('sticky top-0 z-50 w-full', className)}>
      <TopBar />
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
