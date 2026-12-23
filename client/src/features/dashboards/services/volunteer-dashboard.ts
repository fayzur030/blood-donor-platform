import { API_BASE_URL } from '@/config/env'
import { apiFetch } from '@/lib/api'
import type { ApiResponse } from '@/types/api'
import type { VolunteerDashboardData } from '@/types/dashboard'

const VOLUNTEER_DASHBOARD_URL = `${API_BASE_URL.replace(/\/$/, '')}/dashboard/volunteer`

export class VolunteerDashboardApiError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'VolunteerDashboardApiError'
  }
}

export async function getVolunteerDashboard(
  signal?: AbortSignal
): Promise<VolunteerDashboardData> {
  const response = await apiFetch(VOLUNTEER_DASHBOARD_URL, {
    method: 'GET',
    credentials: 'include',
    signal,
  })
  const result = (await response.json().catch(() => null)) as
    | ApiResponse<VolunteerDashboardData>
    | null

  if (!response.ok || !result?.success || !result.data) {
    throw new VolunteerDashboardApiError(
      result?.message ?? 'Volunteer dashboard data could not be loaded.'
    )
  }

  return result.data
}
