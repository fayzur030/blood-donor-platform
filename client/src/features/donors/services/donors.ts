import { API_BASE_URL } from '@/config/env'
import type {
  DonorSearchFilters,
  DonorSearchResult,
} from '@/types/donor'

const DONOR_SEARCH_URL = `${API_BASE_URL.replace(/\/$/, '')}/donors/search`

interface DonorSearchApiResponse {
  success: boolean
  message?: string
  errors?: Record<string, string>
  data?: { donors: DonorSearchResult[] }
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

export async function searchDonors(
  filters: DonorSearchFilters,
  signal?: AbortSignal,
): Promise<DonorSearchResult[]> {
  const params = new URLSearchParams()
  if (filters.bloodGroup) params.set('bloodGroup', filters.bloodGroup)
  if (filters.district) params.set('district', filters.district)
  if (filters.upazila) params.set('upazila', filters.upazila)

  const response = await fetch(`${DONOR_SEARCH_URL}?${params.toString()}`, {
    method: 'GET',
    cache: 'no-store',
    signal,
  })
  const result = (await response.json().catch(() => null)) as
    | DonorSearchApiResponse
    | null

  if (!response.ok || !result?.success || !result.data) {
    throw new DonorSearchApiError(
      result?.message ?? 'Donor search could not be completed.',
      response.status,
      result?.errors,
    )
  }

  return result.data.donors
}
