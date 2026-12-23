import type { Pagination } from '@/types/api'
import type { AccountStatus, DashboardRole } from '@/types/user'

export interface AdminDashboardStats {
  totalUsers: number
  totalDonationRequests: number
  requestStatusDistribution: Array<{
    status: 'pending' | 'inprogress' | 'done' | 'canceled'
    count: number
  }>
  requestCreationByMonth: Array<{
    year: number
    month: number
    count: number
  }>
  totalFunding: number | null
}

export interface ManagedUserItem {
  id: string
  name: string
  email: string
  avatar?: string | null
  role: DashboardRole
  status: AccountStatus
  bloodGroup?: string | null
}

export interface AdminUsersPage extends Pagination {
  users: ManagedUserItem[]
}

export interface GetAllUsersParams {
  status?: AccountStatus
  page?: number
  limit?: number
}
