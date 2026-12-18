import type { DonationRequestStatus } from '@/features/dashboards/types'

export type DonationRequestApiStatus =
  | 'pending'
  | 'in_progress'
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
  createdAt?: string
  updatedAt?: string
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
  'In Progress': 'in_progress',
  Done: 'done',
  Canceled: 'canceled',
}

export const API_TO_DISPLAY_STATUS: Record<
  DonationRequestApiStatus,
  DonationRequestStatus
> = {
  pending: 'Pending',
  in_progress: 'In Progress',
  done: 'Done',
  canceled: 'Canceled',
}
