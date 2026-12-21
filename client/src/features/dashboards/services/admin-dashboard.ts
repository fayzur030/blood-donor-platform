import { API_BASE_URL } from '@/config/env'
import { apiFetch } from '@/lib/api'

const ADMIN_DASHBOARD_STATS_URL = `${API_BASE_URL.replace(/\/$/, '')}/admin/dashboard-stats`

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

interface ApiResponse<T> {
  success: boolean
  message?: string
  data?: T
}

export class AdminDashboardApiError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'AdminDashboardApiError'
  }
}

export async function getAdminDashboardStats(
  signal?: AbortSignal
): Promise<AdminDashboardStats> {
  const response = await apiFetch(ADMIN_DASHBOARD_STATS_URL, {
    method: 'GET',
    credentials: 'include',
    signal,
  })
  const result = (await response.json().catch(() => null)) as
    | ApiResponse<AdminDashboardStats>
    | null

  if (!response.ok || !result?.success || !result.data) {
    throw new AdminDashboardApiError(
      result?.message ?? 'Dashboard statistics could not be loaded.'
    )
  }

  return result.data
}
