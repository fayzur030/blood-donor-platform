import { API_BASE_URL } from '@/config/env'

const DONOR_SEARCH_URL = `${API_BASE_URL.replace(/\/$/, '')}/donors/search`

export interface DonorSearchFilters {
  bloodGroup?: string
  district?: string
  upazila?: string
}

export interface DonorSearchResult {
  id: string
  name: string
  avatar: string | null
  bloodGroup: string | null
  district: string | null
  upazila: string | null
}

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
