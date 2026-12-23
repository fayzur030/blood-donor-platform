export type BloodGroup =
  | 'A+'
  | 'A-'
  | 'B+'
  | 'B-'
  | 'AB+'
  | 'AB-'
  | 'O+'
  | 'O-'

export type DashboardRole = 'donor' | 'volunteer' | 'admin'

export type AccountStatus = 'active' | 'blocked'

export interface DashboardProfile {
  name?: string | null
  avatar?: string | null
  bloodGroup?: string | null
  district?: string | null
  upazila?: string | null
  role: DashboardRole | null
  status: AccountStatus
}

export interface DashboardUser {
  id: string
  name: string
  email: string
}

export interface OwnProfile extends DashboardProfile {
  name: string
}

export interface UpdateOwnProfileInput {
  name: string
  avatar: string | null
  district: string
  upazila: string
}

export interface RegisterAccountInput {
  name: string
  email: string
  password: string
  avatar: string
  bloodGroup: string
  district: string
  upazila: string
}
