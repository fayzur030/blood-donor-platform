import { API_BASE_URL } from '@/config/env'
import { requestJson } from '@/lib/api-request'
import type { VolunteerDashboardData } from '@/types/dashboard'

const VOLUNTEER_DASHBOARD_URL = `${API_BASE_URL}/dashboard/volunteer`

export class VolunteerDashboardApiError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'VolunteerDashboardApiError'
  }
}

export async function getVolunteerDashboard(
  signal?: AbortSignal
): Promise<VolunteerDashboardData> {
  return requestJson<VolunteerDashboardData>(
    VOLUNTEER_DASHBOARD_URL,
    {
      method: 'GET',
      credentials: 'include',
      signal,
    },
    'Volunteer dashboard data could not be loaded.',
    VolunteerDashboardApiError,
    true,
    true
  )
}
