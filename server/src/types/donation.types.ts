import type {
  DonationRequestDocument,
  DonationRequestType,
  UrgencyLevel,
} from '../modules/donations/donation.model.js'

export type DonationRequestInput = {
  recipientName: string
  bloodGroup: string
  district: string
  upazila: string
  hospitalName: string
  fullAddress: string
  donationDate: Date
  donationTime: string
  requestMessage: string
  requestType?: DonationRequestType
  urgencyLevel?: UrgencyLevel
  expiresAt?: Date
  requiredUnits?: number
  contactInfo?: string
}

export type DonationRequestPage = {
  requests: DonationRequestDocument[]
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

export type MyDonationRequestsQuery = {
  status?: unknown
  bloodGroup?: unknown
  page?: unknown
  limit?: unknown
}

export type EmergencyDonationRequestsQuery = {
  bloodGroup?: unknown
  district?: unknown
  upazila?: unknown
  urgencyLevel?: unknown
  page?: unknown
  limit?: unknown
}
