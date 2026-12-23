import { API_BASE_URL } from '@/config/env'
import { apiFetch } from '@/lib/api'
import { parseApiResponse } from '@/lib/api-response'
import type { ApiResponse } from '@/types/api'
import type { OwnProfile, UpdateOwnProfileInput } from '@/types/user'

const OWN_PROFILE_URL = `${API_BASE_URL}/users/profile`

export class ProfileApiError extends Error {
  constructor(message: string, readonly statusCode: number) {
    super(message)
    this.name = 'ProfileApiError'
  }
}

export async function getOwnProfile(
  signal?: AbortSignal
): Promise<OwnProfile> {
  const response = await apiFetch(OWN_PROFILE_URL, {
    method: 'GET',
    credentials: 'include',
    signal,
  })

  return parseApiResponse(
    response,
    'Profile could not be loaded. Please try again.',
    (message, statusCode) => new ProfileApiError(message, statusCode)
  )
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
