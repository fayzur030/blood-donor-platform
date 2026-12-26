import type { Pagination } from '@/types/api'
import type { MatchedDonor } from '@/types/donor'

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

export type EmergencyUrgencyLevel = 'normal' | 'urgent' | 'critical'

export type DonorResponseStatus = 'accepted' | 'rejected'

export interface OwnDonorResponse {
  status: DonorResponseStatus
  respondedAt: string
}

export interface EmergencyDonorResponse
  extends MatchedDonor,
    OwnDonorResponse {
  donorId: string
}

export interface MyEmergencyMatch {
  donor: MatchedDonor | null
  response: OwnDonorResponse | null
}

export interface DonationRequestRecord {
  id: string
  requesterName: string
  requesterEmail?: string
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
  requestType?: 'normal' | 'emergency'
  urgencyLevel?: EmergencyUrgencyLevel
  expiresAt?: string | null
  requiredUnits?: number
  contactInfo?: string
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

export interface EmergencyDonationRequestRecord
  extends PublicDonationRequestRecord {
  requestType: 'emergency'
  urgencyLevel: EmergencyUrgencyLevel
  expiresAt: string | null
}

export interface EmergencyDonationRequestsResponse {
  requests: EmergencyDonationRequestRecord[]
  pagination: Pagination
}

export interface EmergencyRequestFilters {
  bloodGroup?: string
  district?: string
  upazila?: string
  urgencyLevel?: EmergencyUrgencyLevel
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
  requestType?: 'normal' | 'emergency'
  urgencyLevel?: EmergencyUrgencyLevel
  expiresAt?: string
  requiredUnits?: number
  contactInfo?: string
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
