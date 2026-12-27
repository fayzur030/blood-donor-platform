'use client'

import RoleGuard from '@/components/auth/RoleGuard'
import { ReportsDashboard } from '@/features/admin/components/reports-dashboard'

export default function ReportsPage() {
  return (
    <RoleGuard allowedRoles={['admin']}>
      <ReportsDashboard />
    </RoleGuard>
  )
}
