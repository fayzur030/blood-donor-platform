export interface DonorSearchFilters {
  bloodGroup?: string
  district?: string
  upazila?: string
}

export interface PublicDonorProfile {
  name: string
  avatar: string | null
  bloodGroup: string | null
  district: string | null
  upazila: string | null
}

export interface DonorSearchResult extends PublicDonorProfile {
  id: string
}

export type MatchedDonor = PublicDonorProfile
