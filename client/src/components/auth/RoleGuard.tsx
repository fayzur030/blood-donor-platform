'use client'

import { useEffect, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import {
  AlertCircle,
  LoaderCircle,
  LogOut,
  RefreshCw,
  ShieldAlert,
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
  requireActiveRoles = [],
  children,
}: RoleGuardProps) {
  const router = useRouter()
  const { role, profile, isAuthenticated, isLoading, handleLogout } = useDashboard()
  const hasAllowedRole =
    isAuthenticated && role !== null && allowedRoles.includes(role)
  const requiresActive = role !== null && requireActiveRoles.includes(role)
  const isActive = !requiresActive || profile.status === 'active'
  const isAllowed = hasAllowedRole && isActive

  useEffect(() => {
    if (isLoading) return

    if (!isAuthenticated) {
      const requestedUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`
      router.replace(`/login?redirectTo=${encodeURIComponent(requestedUrl)}`)
      return
    }

    if (
      role !== null &&
      !allowedRoles.includes(role) &&
      !requireActiveRoles.includes(role)
    ) {
      router.replace('/dashboard')
    }
  }, [allowedRoles, isAuthenticated, isLoading, requireActiveRoles, role, router])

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
          <span>Loading dashboard…</span>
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
                Could not load your dashboard profile
              </h2>
              <p className='mt-1 text-sm text-muted-foreground'>
                Your role could not be verified. Try loading your profile again or sign out.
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
              Retry
            </Button>
            <Button
              type='button'
              variant='outline'
              size='sm'
              className='gap-2'
              onClick={() => void handleLogout()}
            >
              <LogOut className='size-3.5' aria-hidden='true' />
              Sign Out
            </Button>
          </div>
        </div>
      </div>
    )
  }

  if (hasAllowedRole && !isActive) {
    return (
      <div
        role='alert'
        className='flex min-h-[40vh] items-center justify-center px-4 text-center'
      >
        <div className='flex items-center gap-3 text-sm text-muted-foreground'>
          <ShieldAlert className='size-5 shrink-0 text-destructive' aria-hidden='true' />
          <span>Your active account is required to access this dashboard.</span>
        </div>
      </div>
    )
  }

  if (!isAllowed) return null

  return children
}
