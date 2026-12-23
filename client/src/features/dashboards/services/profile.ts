import { API_BASE_URL } from '@/config/env'
import { requestJson } from '@/lib/api-request'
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
  return requestJson<OwnProfile>(
    OWN_PROFILE_URL,
    {
      method: 'GET',
      credentials: 'include',
      signal,
    },
    'Profile could not be loaded. Please try again.',
    ProfileApiError
  )
}

export async function updateOwnProfile(
  input: UpdateOwnProfileInput
): Promise<OwnProfile> {
  return requestJson<OwnProfile>(
    OWN_PROFILE_URL,
    {
      method: 'PATCH',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    },
    'Profile could not be updated. Please try again.',
    ProfileApiError,
    true,
    true
  )
}
