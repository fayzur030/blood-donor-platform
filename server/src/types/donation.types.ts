import type { DonationRequestDocument } from '../modules/donations/donation.model.js'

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
