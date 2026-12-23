import { API_BASE_URL } from '@/config/env'
import { requestJson } from '@/lib/api-request'
import type { AdminDashboardStats } from '@/types/admin'

const ADMIN_DASHBOARD_STATS_URL = `${API_BASE_URL}/admin/dashboard-stats`

export class AdminDashboardApiError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'AdminDashboardApiError'
  }
}

export async function getAdminDashboardStats(
  signal?: AbortSignal
): Promise<AdminDashboardStats> {
  return requestJson<AdminDashboardStats>(
    ADMIN_DASHBOARD_STATS_URL,
    {
      method: 'GET',
      credentials: 'include',
      signal,
    },
    'Dashboard statistics could not be loaded.',
    AdminDashboardApiError,
    true,
    true
  )
}
