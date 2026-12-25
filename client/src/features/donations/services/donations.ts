import { API_BASE_URL } from '@/config/env'
import { requestJson } from '@/lib/api-request'
import type {
  CreateDonationRequestInput,
  DonationRequestApiStatus,
  DonationRequestRecord,
  DonorResponseStatus,
  EmergencyDonationRequestsResponse,
  EmergencyDonorResponse,
  EmergencyRequestFilters,
  MyEmergencyMatch,
  OwnDonorResponse,
  ListMyDonationRequestsParams,
  MyDonationRequestsResponse,
  PublicDonationRequestsResponse,
  UpdateDonationRequestInput,
} from '@/types/donation'
import type { MatchedDonor } from '@/types/donor'

const DONATIONS_API_URL = `${API_BASE_URL}/donations`

export class DonationRequestApiError extends Error {
  constructor(
    message: string,
    readonly statusCode: number,
    readonly fieldErrors?: Record<string, string>,
  ) {
    super(message)
    this.name = 'DonationRequestApiError'
  }
}

export async function createDonationRequest(
  input: CreateDonationRequestInput,
): Promise<void> {
  await requestJson(
    DONATIONS_API_URL,
    {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(input),
    },
    'The donation request could not be created.',
    DonationRequestApiError,
  )
}

export async function getMyDonationRequests(
  params: ListMyDonationRequestsParams = {},
  signal?: AbortSignal,
): Promise<MyDonationRequestsResponse> {
  const searchParams = new URLSearchParams()

  if (params.status) searchParams.set('status', params.status)
  if (params.bloodGroup) searchParams.set('bloodGroup', params.bloodGroup)
  if (params.page) searchParams.set('page', String(params.page))
  if (params.limit) searchParams.set('limit', String(params.limit))

  const query = searchParams.toString()
  const data = await requestJson<MyDonationRequestsResponse>(
    `${DONATIONS_API_URL}/my${query ? `?${query}` : ''}`,
    {
      method: 'GET',
      credentials: 'include',
      signal,
    },
    'Your donation requests could not be loaded.',
    DonationRequestApiError,
  )

  return (
    data ?? {
      requests: [],
      pagination: { page: 1, limit: 10, total: 0, totalPages: 1 },
    }
  )
}

export async function getPendingDonationRequests(
  params: { page?: number; limit?: number } = {},
  signal?: AbortSignal,
): Promise<PublicDonationRequestsResponse> {
  const searchParams = new URLSearchParams()

  if (params.page) searchParams.set('page', String(params.page))
  if (params.limit) searchParams.set('limit', String(params.limit))

  const query = searchParams.toString()
  const data = await requestJson<PublicDonationRequestsResponse>(
    `${DONATIONS_API_URL}/pending${query ? `?${query}` : ''}`,
    {
      method: 'GET',
      signal,
    },
    'Pending donation requests could not be loaded.',
    DonationRequestApiError,
    false,
  )

  return (
    data ?? {
      requests: [],
      pagination: { page: 1, limit: 9, total: 0, totalPages: 1 },
    }
  )
}

export async function getEmergencyDonationRequests(
  filters: EmergencyRequestFilters = {},
  params: { page?: number; limit?: number } = {},
  signal?: AbortSignal,
): Promise<EmergencyDonationRequestsResponse> {
  const searchParams = new URLSearchParams()

  if (filters.bloodGroup) searchParams.set('bloodGroup', filters.bloodGroup)
  if (filters.district) searchParams.set('district', filters.district)
  if (filters.upazila) searchParams.set('upazila', filters.upazila)
  if (filters.urgencyLevel) {
    searchParams.set('urgencyLevel', filters.urgencyLevel)
  }
  if (params.page) searchParams.set('page', String(params.page))
  if (params.limit) searchParams.set('limit', String(params.limit))

  const query = searchParams.toString()
  const data = await requestJson<EmergencyDonationRequestsResponse>(
    `${DONATIONS_API_URL}/emergency${query ? `?${query}` : ''}`,
    { method: 'GET', signal },
    'Emergency donation requests could not be loaded.',
    DonationRequestApiError,
    false,
    true
  )

  return data
}

export async function getEmergencyRequestMatches(
  donationId: string,
  signal?: AbortSignal,
): Promise<MatchedDonor[]> {
  const data = await requestJson<{ donors: MatchedDonor[] }>(
    `${DONATIONS_API_URL}/${encodeURIComponent(donationId)}/matches`,
    { method: 'GET', credentials: 'include', signal },
    'Matched donors could not be loaded.',
    DonationRequestApiError,
    true,
    true
  )

  return data.donors
}

export async function getMyEmergencyMatch(
  donationId: string,
  signal?: AbortSignal,
): Promise<MyEmergencyMatch> {
  const data = await requestJson<MyEmergencyMatch>(
    `${DONATIONS_API_URL}/${encodeURIComponent(donationId)}/my-match`,
    { method: 'GET', credentials: 'include', signal },
    'Your emergency match could not be loaded.',
    DonationRequestApiError,
    true,
    true
  )

  return data
}

export async function getEmergencyRequestResponses(
  donationId: string,
  signal?: AbortSignal,
): Promise<EmergencyDonorResponse[]> {
  const data = await requestJson<{ responses: EmergencyDonorResponse[] }>(
    `${DONATIONS_API_URL}/${encodeURIComponent(donationId)}/responses`,
    { method: 'GET', credentials: 'include', signal },
    'Donor responses could not be loaded.',
    DonationRequestApiError,
    true,
    true
  )

  return data.responses
}

export async function submitEmergencyDonorResponse(
  donationId: string,
  status: DonorResponseStatus,
): Promise<OwnDonorResponse> {
  const data = await requestJson<{ response: OwnDonorResponse }>(
    `${DONATIONS_API_URL}/${encodeURIComponent(donationId)}/responses`,
    {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    },
    'Your response could not be saved.',
    DonationRequestApiError,
    true,
    true
  )

  return data.response
}

export async function getDonationRequest(
  donationId: string,
  signal?: AbortSignal,
): Promise<DonationRequestRecord> {
  const data = await requestJson<DonationRequestRecord>(
    `${DONATIONS_API_URL}/${encodeURIComponent(donationId)}`,
    {
      method: 'GET',
      credentials: 'include',
      signal,
    },
    'The donation request could not be loaded.',
    DonationRequestApiError,
  )

  if (!data) {
    throw new DonationRequestApiError(
      'The donation request could not be loaded.',
      500,
    )
  }

  return data
}

export async function confirmDonationInterest(
  donationId: string,
): Promise<DonationRequestRecord> {
  const data = await requestJson<DonationRequestRecord>(
    `${DONATIONS_API_URL}/${encodeURIComponent(donationId)}/donors`,
    {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({}),
    },
    'Your donation interest could not be confirmed. Please try again.',
    DonationRequestApiError,
  )

  if (!data) {
    throw new DonationRequestApiError(
      'Your donation interest could not be confirmed. Please try again.',
      500,
    )
  }

  return data
}

export async function getAllDonationRequests(
  params: ListMyDonationRequestsParams = {},
  signal?: AbortSignal,
): Promise<MyDonationRequestsResponse> {
  const searchParams = new URLSearchParams()

  if (params.status) searchParams.set('status', params.status)
  if (params.bloodGroup) searchParams.set('bloodGroup', params.bloodGroup)
  if (params.page) searchParams.set('page', String(params.page))
  if (params.limit) searchParams.set('limit', String(params.limit))

  const query = searchParams.toString()
  const data = await requestJson<MyDonationRequestsResponse>(
    `${DONATIONS_API_URL}${query ? `?${query}` : ''}`,
    {
      method: 'GET',
      credentials: 'include',
      signal,
    },
    'Donation requests could not be loaded.',
    DonationRequestApiError,
  )

  return (
    data ?? {
      requests: [],
      pagination: { page: 1, limit: 10, total: 0, totalPages: 1 },
    }
  )
}

export async function updateDonationRequest(
  donationId: string,
  input: UpdateDonationRequestInput,
): Promise<void> {
  await requestJson(
    `${DONATIONS_API_URL}/${encodeURIComponent(donationId)}`,
    {
      method: 'PATCH',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(input),
    },
    'The donation request could not be updated.',
    DonationRequestApiError,
  )
}

export async function deleteDonationRequest(
  donationId: string,
): Promise<void> {
  await requestJson(
    `${DONATIONS_API_URL}/${encodeURIComponent(donationId)}`,
    {
      method: 'DELETE',
      credentials: 'include',
    },
    'The donation request could not be deleted.',
    DonationRequestApiError,
  )
}

export async function updateDonationRequestStatus(
  donationId: string,
  status: DonationRequestApiStatus,
): Promise<void> {
  await requestJson(
    `${DONATIONS_API_URL}/${encodeURIComponent(donationId)}/status`,
    {
      method: 'PATCH',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ status }),
    },
    'The donation request status could not be updated.',
    DonationRequestApiError,
  )
}
