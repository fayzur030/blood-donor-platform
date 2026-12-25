export interface DonorSearchFilters {
  bloodGroup?: string
  district?: string
  upazila?: string
}

export interface DonorSearchResult {
  name: string
  avatar: string | null
  bloodGroup: string | null
  district: string | null
  upazila: string | null
}

export type MatchedDonor = DonorSearchResult
