import { API_BASE_URL } from '@/config/env'
import { requestJson } from '@/lib/api-request'
import type {
  DonorSearchFilters,
  DonorSearchResult,
} from '@/types/donor'

const DONOR_SEARCH_URL = `${API_BASE_URL}/donors/search`

export type GetPublicDonorOptions = {
  signal?: AbortSignal
  cookie?: string
}

export class DonorSearchApiError extends Error {
  constructor(
    message: string,
    readonly statusCode: number,
    readonly fieldErrors?: Record<string, string>,
  ) {
    super(message)
    this.name = 'DonorSearchApiError'
  }
}

export async function getPublicDonor(
  donorId: string,
  options: GetPublicDonorOptions = {},
): Promise<DonorSearchResult> {
  const data = await requestJson<{ donor: DonorSearchResult }>(
    `${API_BASE_URL}/donors/${encodeURIComponent(donorId)}`,
    {
      method: 'GET',
      cache: 'no-store',
      signal: options.signal,
      ...(options.cookie ? { headers: { cookie: options.cookie } } : {}),
    },
    'Donor profile could not be loaded.',
    DonorSearchApiError,
    false,
    true
  )

  return data.donor
}

export async function searchDonors(
  filters: DonorSearchFilters,
  signal?: AbortSignal,
): Promise<DonorSearchResult[]> {
  const params = new URLSearchParams()
  if (filters.bloodGroup) params.set('bloodGroup', filters.bloodGroup)
  if (filters.district) params.set('district', filters.district)
  if (filters.upazila) params.set('upazila', filters.upazila)

  const data = await requestJson<{ donors: DonorSearchResult[] }>(
    `${DONOR_SEARCH_URL}?${params.toString()}`,
    {
      method: 'GET',
      cache: 'no-store',
      signal,
    },
    'Donor search could not be completed.',
    DonorSearchApiError,
    true,
    true
  )

  return data.donors
}
