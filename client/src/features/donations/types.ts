import type { DonationRequestStatus } from '@/features/dashboards/types'

export type DonationRequestApiStatus =
  | 'pending'
  | 'inprogress'
  | 'done'
  | 'canceled'

export interface DonationRequestRecord {
  id: string
  requesterName: string
  requesterEmail: string
  recipientName: string
  bloodGroup: string
  district: string
  upazila: string
  hospitalName: string
  fullAddress: string
  donationDate: string
  donationTime: string
  requestMessage: string
  status: DonationRequestApiStatus
  donorName?: string
  donorEmail?: string
  createdAt?: string
  updatedAt?: string
}

export interface PublicDonationRequestRecord {
  id: string
  recipientName: string
  bloodGroup: string
  district: string
  upazila: string
  donationDate: string
  donationTime: string
  status: DonationRequestApiStatus
}

export interface PublicDonationRequestsResponse {
  requests: PublicDonationRequestRecord[]
  pagination: DonationRequestPagination
}

export interface DonationRequestPagination {
  page: number
  limit: number
  total: number
  totalPages: number
}

export const DISPLAY_TO_API_STATUS: Record<
  DonationRequestStatus,
  DonationRequestApiStatus
> = {
  Pending: 'pending',
  inprogress: 'inprogress',
  Done: 'done',
  Canceled: 'canceled',
}

export const API_TO_DISPLAY_STATUS: Record<
  DonationRequestApiStatus,
  DonationRequestStatus
> = {
  pending: 'Pending',
  inprogress: 'inprogress',
  done: 'Done',
  canceled: 'Canceled',
}
