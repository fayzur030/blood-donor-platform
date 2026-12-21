import { API_BASE_URL } from '@/config/env'
import { apiFetch } from '@/lib/api'
import type { DashboardProfile } from '../types'

const OWN_PROFILE_URL = `${API_BASE_URL.replace(/\/$/, '')}/users/profile`

export interface OwnProfile extends DashboardProfile {
  name: string
}

export interface UpdateOwnProfileInput {
  name: string
  avatar: string | null
  district: string
  upazila: string
}

interface ApiResponse<T> {
  success: boolean
  message?: string
  data?: T
}

export class ProfileApiError extends Error {
  constructor(message: string, readonly statusCode: number) {
    super(message)
    this.name = 'ProfileApiError'
  }
}

export async function updateOwnProfile(
  input: UpdateOwnProfileInput
): Promise<OwnProfile> {
  const response = await apiFetch(OWN_PROFILE_URL, {
    method: 'PATCH',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })
  const result = (await response.json().catch(() => null)) as
    | ApiResponse<OwnProfile>
    | null

  if (!response.ok || !result?.success || !result.data) {
    throw new ProfileApiError(
      result?.message ?? 'Profile could not be updated. Please try again.',
      response.status
    )
  }

  return result.data
}
