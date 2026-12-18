'use client'

import RoleGuard from '@/components/auth/RoleGuard'
import { useDashboard } from '@/features/dashboards/components/dashboard-context'
import { AdminDashboardHome } from '@/features/dashboards/components/roles/admin-dashboard'
import { DonorDashboardHome } from '@/features/dashboards/components/roles/donor-dashboard'
import { VolunteerDashboardHome } from '@/features/dashboards/components/roles/volunteer-dashboard'

const ADMIN_ROLE: ('admin')[] = ['admin']

export default function DashboardPage() {
  const { role } = useDashboard()
  const dashboardHome =
    role === 'admin' ? (
      <AdminDashboardHome />
    ) : role === 'volunteer' ? (
      <VolunteerDashboardHome />
    ) : role === 'donor' ? (
      <DonorDashboardHome />
    ) : null

  return (
    <RoleGuard
      allowedRoles={['admin', 'donor', 'volunteer']}
      requireActiveRoles={ADMIN_ROLE}
    >
      {dashboardHome}
    </RoleGuard>
  )
}
