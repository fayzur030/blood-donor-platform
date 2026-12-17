'use client'

import { useDashboard } from '@/features/dashboards/components/dashboard-context'
import { AdminDashboardHome } from '@/features/dashboards/components/roles/admin-dashboard'
import { DonorDashboardHome } from '@/features/dashboards/components/roles/donor-dashboard'
import { VolunteerDashboardHome } from '@/features/dashboards/components/roles/volunteer-dashboard'

export default function DashboardPage() {
  const { role } = useDashboard()

  if (role === 'admin') {
    return <AdminDashboardHome />
  }

  if (role === 'volunteer') {
    return <VolunteerDashboardHome />
  }

  return <DonorDashboardHome />
}
