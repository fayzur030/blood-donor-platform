import type { Pagination } from '@/types/api'

export type FundingStatus = 'pending' | 'completed' | 'canceled' | 'failed'

export type CancellationOutcome =
  | 'canceled'
  | 'already_completed'
  | 'already_expired'

export interface FundingRecord {
  id: string
  funderName: string
  amount: number
  currency: string
  status: FundingStatus
  createdAt?: string
}

export interface FundingHistoryResponse {
  fundings: FundingRecord[]
  pagination: Pagination
}

export interface CreateFundingCheckoutInput {
  amount: number
}

export interface FundingHistoryParams {
  status?: FundingStatus
  page?: number
  limit?: number
}

export interface CheckoutResponse {
  fundingId: string
  checkoutUrl: string
  amount: number
  currency: string
  status: FundingStatus
}

export interface FundingCheckoutStatusResponse {
  fundingId: string
  amount: number
  currency: string
  status: FundingStatus
}

export interface CancellationResponse {
  fundingId: string
  outcome: CancellationOutcome
  status: FundingStatus
}
