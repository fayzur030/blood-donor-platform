import { API_BASE_URL } from '@/config/env'
import { apiFetch } from '@/lib/api'

import type {
  CancellationResponse,
  CheckoutResponse,
  FundingCheckoutStatusResponse,
  FundingHistoryResponse,
  FundingStatus,
} from '../types'

const FUNDING_API_URL = `${API_BASE_URL.replace(/\/$/, '')}/funding`

export interface CreateFundingCheckoutInput {
  amount: number
}

export interface FundingHistoryParams {
  status?: FundingStatus
  page?: number
  limit?: number
}

interface ApiResponse<T> {
  success: boolean
  message?: string
  errors?: Record<string, string>
  data?: T
}

export class FundingApiError extends Error {
  constructor(
    message: string,
    readonly statusCode: number,
    readonly fieldErrors?: Record<string, string>
  ) {
    super(message)
    this.name = 'FundingApiError'
  }
}

async function requestData<T>(
  url: string,
  options: RequestInit,
  fallbackMessage: string
): Promise<T> {
  const response = await apiFetch(url, options)
  const result = (await response
    .json()
    .catch(() => null)) as ApiResponse<T> | null

  if (!response.ok || !result?.success) {
    throw new FundingApiError(
      result?.message ?? fallbackMessage,
      response.status,
      result?.errors
    )
  }

  return result.data as T
}

export async function createFundingCheckout(
  input: CreateFundingCheckoutInput
): Promise<CheckoutResponse> {
  const data = await requestData<CheckoutResponse>(
    `${FUNDING_API_URL}/checkout`,
    {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(input),
    },
    'Funding checkout session could not be created. Please try again.'
  )

  if (!data) {
    throw new FundingApiError(
      'Funding checkout session could not be created. Please try again.',
      500
    )
  }

  return data
}

export async function getMyFunding(
  params: FundingHistoryParams = {},
  signal?: AbortSignal
): Promise<FundingHistoryResponse> {
  const data = await requestData<FundingHistoryResponse>(
    `${FUNDING_API_URL}/my${buildFundingQuery(params)}`,
    {
      method: 'GET',
      credentials: 'include',
      signal,
    },
    'Your funding history could not be loaded. Please try again.'
  )

  return (
    data ?? {
      fundings: [],
      pagination: { page: 1, limit: 10, total: 0, totalPages: 1 },
    }
  )
}

export async function getFundingCheckoutStatus(
  sessionId: string
): Promise<FundingCheckoutStatusResponse> {
  const query = new URLSearchParams({ session_id: sessionId })
  const data = await requestData<FundingCheckoutStatusResponse>(
    `${FUNDING_API_URL}/checkout/status?${query.toString()}`,
    {
      method: 'GET',
      credentials: 'include',
    },
    'Funding payment status could not be verified. Please try again.'
  )

  if (!data) {
    throw new FundingApiError(
      'Funding payment status could not be verified. Please try again.',
      500
    )
  }

  return data
}

export async function getAllFunding(
  params: FundingHistoryParams = {},
  signal?: AbortSignal
): Promise<FundingHistoryResponse> {
  const data = await requestData<FundingHistoryResponse>(
    `${FUNDING_API_URL}${buildFundingQuery(params)}`,
    {
      method: 'GET',
      credentials: 'include',
      signal,
    },
    'Funding history could not be loaded. Please try again.'
  )

  return (
    data ?? {
      fundings: [],
      pagination: { page: 1, limit: 10, total: 0, totalPages: 1 },
    }
  )
}

export async function cancelFunding(
  fundingId: string
): Promise<CancellationResponse> {
  const data = await requestData<CancellationResponse>(
    `${FUNDING_API_URL}/${encodeURIComponent(fundingId)}/cancel`,
    {
      method: 'POST',
      credentials: 'include',
    },
    'Funding payment could not be canceled. Please try again.'
  )

  if (!data) {
    throw new FundingApiError(
      'Funding payment could not be canceled. Please try again.',
      500
    )
  }

  return data
}

function buildFundingQuery(params: FundingHistoryParams): string {
  const searchParams = new URLSearchParams()

  if (params.status) searchParams.set('status', params.status)
  if (params.page) searchParams.set('page', String(params.page))
  if (params.limit) searchParams.set('limit', String(params.limit))

  const query = searchParams.toString()
  return query ? `?${query}` : ''
}
