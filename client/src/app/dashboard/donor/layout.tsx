import type { ReactNode } from 'react'

import RoleGuard from '@/components/auth/RoleGuard'

export default function DonorLayout({ children }: { children: ReactNode }) {
  return <RoleGuard allowedRoles={['donor']}>{children}</RoleGuard>
}
