import type { Pagination } from '@/types/api'

export type DonationRequestStatus =
  | 'Pending'
  | 'inprogress'
  | 'Done'
  | 'Canceled'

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
  pagination: Pagination
}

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
  pagination: Pagination
}

export interface ListMyDonationRequestsParams {
  status?: DonationRequestApiStatus
  bloodGroup?: string
  page?: number
  limit?: number
}
