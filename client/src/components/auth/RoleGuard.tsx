'use client'

import { useEffect, type ReactNode } from 'react'
import { usePathname, useRouter } from '@/i18n/navigation'
import { useTranslations } from 'next-intl'
import {
  AlertCircle,
  LoaderCircle,
  LogOut,
  RefreshCw,
} from 'lucide-react'

import { Button } from '@/components/ui/button'
import { useDashboard } from '@/features/dashboards/components/dashboard-context'
import type { DashboardRole } from '@/types/user'

interface RoleGuardProps {
  allowedRoles: DashboardRole[]
  requireActiveRoles?: DashboardRole[]
  children: ReactNode
}

export default function RoleGuard({
  allowedRoles,
  children,
}: RoleGuardProps) {
  const t = useTranslations('Dashboard.guard')
  const router = useRouter()
  const pathname = usePathname()
  const { role, isAuthenticated, isLoading, handleLogout } = useDashboard()
  const hasAllowedRole =
    isAuthenticated && role !== null && allowedRoles.includes(role)
  const isAllowed = hasAllowedRole

  useEffect(() => {
    if (isLoading) return

    if (!isAuthenticated) {
      const requestedUrl = `${pathname}${window.location.search}${window.location.hash}`
      router.replace(`/login?redirectTo=${encodeURIComponent(requestedUrl)}`)
      return
    }

    if (role !== null && !allowedRoles.includes(role)) {
      router.replace('/dashboard')
    }
  }, [allowedRoles, isAuthenticated, isLoading, pathname, role, router])

  if (isLoading) {
    return (
      <div
        role='status'
        aria-live='polite'
        className='flex min-h-[40vh] items-center justify-center'
      >
        <div className='flex items-center gap-3 text-sm text-muted-foreground'>
          <LoaderCircle
            className='size-5 animate-spin text-primary'
            aria-hidden='true'
          />
          <span>{t('loading')}</span>
        </div>
      </div>
    )
  }

  if (!isAuthenticated) return null

  if (role === null) {
    return (
      <div className='flex min-h-[40vh] items-center justify-center px-4'>
        <div
          role='alert'
          className='flex w-full max-w-lg flex-col gap-4 rounded-xl border border-destructive/30 bg-destructive/5 p-5 sm:flex-row sm:items-center sm:justify-between'
        >
          <div className='flex items-start gap-3'>
            <span className='flex size-9 shrink-0 items-center justify-center rounded-full bg-destructive/10 text-destructive'>
              <AlertCircle className='size-4' aria-hidden='true' />
            </span>
            <div>
              <h2 className='font-heading text-base font-semibold text-foreground'>
                {t('profileErrorTitle')}
              </h2>
              <p className='mt-1 text-sm text-muted-foreground'>
                {t('profileErrorDescription')}
              </p>
            </div>
          </div>
          <div className='flex shrink-0 gap-2 sm:flex-col'>
            <Button
              type='button'
              variant='outline'
              size='sm'
              className='gap-2'
              onClick={() => window.location.reload()}
            >
              <RefreshCw className='size-3.5' aria-hidden='true' />
              {t('retry')}
            </Button>
            <Button
              type='button'
              variant='outline'
              size='sm'
              className='gap-2'
              onClick={() => void handleLogout()}
            >
              <LogOut className='size-3.5' aria-hidden='true' />
              {t('signOut')}
            </Button>
          </div>
        </div>
      </div>
    )
  }

  if (!isAllowed) return null

  return children
}
