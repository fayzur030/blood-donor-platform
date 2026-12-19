import { API_BASE_URL } from '@/config/env'
import type { DonationRequestApiStatus } from '@/features/donations/types'

const VOLUNTEER_DASHBOARD_URL = `${API_BASE_URL.replace(/\/$/, '')}/dashboard/volunteer`

export interface VolunteerRecentRequest {
  id: string
  recipientName: string
  bloodGroup: string
  district: string
  upazila: string
  hospitalName: string
  donationDate: string
  donationTime: string
  status: DonationRequestApiStatus
}

export interface VolunteerDashboardData {
  totalRequests: number
  pendingReview: number
  inProgress: number
  totalFunding: number | null
  recentRequests: VolunteerRecentRequest[]
}

interface ApiResponse<T> {
  success: boolean
  message?: string
  data?: T
}

export class VolunteerDashboardApiError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'VolunteerDashboardApiError'
  }
}

export async function getVolunteerDashboard(
  signal?: AbortSignal
): Promise<VolunteerDashboardData> {
  const response = await fetch(VOLUNTEER_DASHBOARD_URL, {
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
