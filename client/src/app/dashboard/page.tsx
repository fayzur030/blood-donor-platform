'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

import { useDashboard } from '@/features/dashboards/components/dashboard-context'
import { AdminDashboardHome } from '@/features/dashboards/components/roles/admin-dashboard'
import { DonorDashboardHome } from '@/features/dashboards/components/roles/donor-dashboard'
import { VolunteerDashboardHome } from '@/features/dashboards/components/roles/volunteer-dashboard'

export default function DashboardPage() {
  const router = useRouter()
  const { role, isAuthenticated, isLoading } = useDashboard()

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      router.replace(`/dashboard/${role}`)
    }
  }, [isAuthenticated, isLoading, role, router])

  if (role === 'admin') {
    return <AdminDashboardHome />
  }

  if (role === 'volunteer') {
    return <VolunteerDashboardHome />
  }

  return <DonorDashboardHome />
}
