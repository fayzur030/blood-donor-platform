import type { ReactNode } from 'react'

import RoleGuard from '@/components/auth/RoleGuard'

export default function VolunteerLayout({ children }: { children: ReactNode }) {
  return <RoleGuard allowedRoles={['volunteer']}>{children}</RoleGuard>
}
