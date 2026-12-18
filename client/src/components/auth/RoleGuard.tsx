'use client'

import { useEffect, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { LoaderCircle, ShieldAlert } from 'lucide-react'

import { useDashboard } from '@/features/dashboards/components/dashboard-context'
import type { DashboardRole } from '@/features/dashboards/types'

interface RoleGuardProps {
  allowedRoles: DashboardRole[]
  children: ReactNode
}

export default function RoleGuard({ allowedRoles, children }: RoleGuardProps) {
  const router = useRouter()
  const { role, isAuthenticated, isLoading } = useDashboard()
  const isAllowed =
    isAuthenticated && role !== null && allowedRoles.includes(role)

  useEffect(() => {
    if (isLoading) return

    if (!isAuthenticated) {
      router.replace('/login')
      return
    }

    if (role !== null && !allowedRoles.includes(role)) {
      router.replace('/dashboard')
    }
  }, [allowedRoles, isAuthenticated, isLoading, role, router])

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

  if (!isAllowed) return null

  return children
}
