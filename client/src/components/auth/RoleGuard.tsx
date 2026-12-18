'use client'

import { useEffect, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'

import { useDashboard } from '@/features/dashboards/components/dashboard-context'
import type { DashboardRole } from '@/features/dashboards/types'

interface RoleGuardProps {
  allowedRoles: DashboardRole[]
  children: ReactNode
}

export default function RoleGuard({ allowedRoles, children }: RoleGuardProps) {
  const router = useRouter()
  const { role, isAuthenticated, isLoading } = useDashboard()
  const isAllowed = isAuthenticated && allowedRoles.includes(role)

  useEffect(() => {
    if (isLoading) return

    if (!isAuthenticated) {
      router.replace('/login')
      return
    }

    if (!allowedRoles.includes(role)) {
      router.replace(`/dashboard/${role}`)
    }
  }, [allowedRoles, isAuthenticated, isLoading, role, router])

  if (isLoading || !isAllowed) return null

  return children
}
