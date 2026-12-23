import { API_BASE_URL } from '@/config/env'
import { requestJson } from '@/lib/api-request'
import type {
  CancellationResponse,
  CheckoutResponse,
  CreateFundingCheckoutInput,
  FundingCheckoutStatusResponse,
  FundingHistoryParams,
  FundingHistoryResponse,
} from '@/types/funding'

const FUNDING_API_URL = `${API_BASE_URL}/funding`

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

export async function createFundingCheckout(
  input: CreateFundingCheckoutInput
): Promise<CheckoutResponse> {
  const data = await requestJson<CheckoutResponse>(
    `${FUNDING_API_URL}/checkout`,
    {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(input),
    },
    'Funding checkout session could not be created. Please try again.',
    FundingApiError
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
  const data = await requestJson<FundingHistoryResponse>(
    `${FUNDING_API_URL}/my${buildFundingQuery(params)}`,
    {
      method: 'GET',
      credentials: 'include',
      signal,
    },
    'Your funding history could not be loaded. Please try again.',
    FundingApiError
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
  const data = await requestJson<FundingCheckoutStatusResponse>(
    `${FUNDING_API_URL}/checkout/status?${query.toString()}`,
    {
      method: 'GET',
      credentials: 'include',
    },
    'Funding payment status could not be verified. Please try again.',
    FundingApiError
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
  const data = await requestJson<FundingHistoryResponse>(
    `${FUNDING_API_URL}${buildFundingQuery(params)}`,
    {
      method: 'GET',
      credentials: 'include',
      signal,
    },
    'Funding history could not be loaded. Please try again.',
    FundingApiError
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
  const data = await requestJson<CancellationResponse>(
    `${FUNDING_API_URL}/${encodeURIComponent(fundingId)}/cancel`,
    {
      method: 'POST',
      credentials: 'include',
    },
    'Funding payment could not be canceled. Please try again.',
    FundingApiError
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
