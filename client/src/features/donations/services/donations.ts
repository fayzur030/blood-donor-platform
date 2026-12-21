import { API_BASE_URL } from '@/config/env'
import { apiFetch } from '@/lib/api'

import type {
  DonationRequestApiStatus,
  DonationRequestPagination,
  DonationRequestRecord,
  PublicDonationRequestsResponse,
} from '../types'

const DONATIONS_API_URL = `${API_BASE_URL.replace(/\/$/, '')}/donations`

export interface CreateDonationRequestInput {
  recipientName: string
  bloodGroup: string
  district: string
  upazila: string
  hospitalName: string
  fullAddress: string
  donationDate: string
  donationTime: string
  requestMessage: string
}

export type UpdateDonationRequestInput = CreateDonationRequestInput

export interface MyDonationRequestsResponse {
  requests: DonationRequestRecord[]
  pagination: DonationRequestPagination
}

export interface ListMyDonationRequestsParams {
  status?: DonationRequestApiStatus
  bloodGroup?: string
  page?: number
  limit?: number
}

interface ApiResponse<T> {
  success: boolean
  message?: string
  errors?: Record<string, string>
  data?: T
}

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

async function requestData<T>(
  url: string,
  options: RequestInit,
  fallbackMessage: string,
  requiresAuth = true,
): Promise<T> {
  // Protected requests use apiFetch so they include the JWT.
  // Public requests keep using plain fetch.
  const response = requiresAuth
    ? await apiFetch(url, options)
    : await fetch(url, options)
  const result = (await response
    .json()
    .catch(() => null)) as ApiResponse<T> | null

  if (!response.ok || !result?.success) {
    throw new DonationRequestApiError(
      result?.message ?? fallbackMessage,
      response.status,
      result?.errors,
    )
  }

  return result.data as T
}

export async function createDonationRequest(
  input: CreateDonationRequestInput,
): Promise<void> {
  await requestData(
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
  const data = await requestData<MyDonationRequestsResponse>(
    `${DONATIONS_API_URL}/my${query ? `?${query}` : ''}`,
    {
      method: 'GET',
      credentials: 'include',
      signal,
    },
    'Your donation requests could not be loaded.',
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
  const data = await requestData<PublicDonationRequestsResponse>(
    `${DONATIONS_API_URL}/pending${query ? `?${query}` : ''}`,
    {
      method: 'GET',
      signal,
    },
    'Pending donation requests could not be loaded.',
    false,
  )

  return (
    data ?? {
      requests: [],
      pagination: { page: 1, limit: 9, total: 0, totalPages: 1 },
    }
  )
}

export async function getDonationRequest(
  donationId: string,
  signal?: AbortSignal,
): Promise<DonationRequestRecord> {
  const data = await requestData<DonationRequestRecord>(
    `${DONATIONS_API_URL}/${encodeURIComponent(donationId)}`,
    {
      method: 'GET',
      credentials: 'include',
      signal,
    },
    'The donation request could not be loaded.',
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
  const data = await requestData<DonationRequestRecord>(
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
  const data = await requestData<MyDonationRequestsResponse>(
    `${DONATIONS_API_URL}${query ? `?${query}` : ''}`,
    {
      method: 'GET',
      credentials: 'include',
      signal,
    },
    'Donation requests could not be loaded.',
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
  await requestData(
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
  )
}

export async function deleteDonationRequest(
  donationId: string,
): Promise<void> {
  await requestData(
    `${DONATIONS_API_URL}/${encodeURIComponent(donationId)}`,
    {
      method: 'DELETE',
      credentials: 'include',
    },
    'The donation request could not be deleted.',
  )
}

export async function updateDonationRequestStatus(
  donationId: string,
  status: DonationRequestApiStatus,
): Promise<void> {
  await requestData(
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
  )
}
