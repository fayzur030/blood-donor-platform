'use client'

import { useEffect, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { LoaderCircle, ShieldAlert } from 'lucide-react'

import { useDashboard } from '@/features/dashboards/components/dashboard-context'
import type { DashboardRole } from '@/features/dashboards/types'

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
  const { role, profile, isAuthenticated, isLoading } = useDashboard()
  const hasAllowedRole =
    isAuthenticated && role !== null && allowedRoles.includes(role)
  const requiresActive = role !== null && requireActiveRoles.includes(role)
  const isActive = !requiresActive || profile.status === 'active'
  const isAllowed = hasAllowedRole && isActive

  useEffect(() => {
    if (isLoading) return

    if (!isAuthenticated) {
      router.replace('/login')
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
      <div
        role='alert'
        className='flex min-h-[40vh] items-center justify-center px-4 text-center'
      >
        <div className='flex items-center gap-3 text-sm text-muted-foreground'>
          <ShieldAlert className='size-5 shrink-0 text-muted-foreground' aria-hidden='true' />
          <span>Your dashboard role could not be verified.</span>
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
