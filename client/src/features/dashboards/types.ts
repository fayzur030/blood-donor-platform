import type { LucideIcon } from 'lucide-react'

export type DashboardRole = 'donor' | 'volunteer' | 'admin'
export type AccountStatus = 'active' | 'blocked'
export type DonationRequestStatus =
  | 'Pending'
  | 'inprogress'
  | 'Done'
  | 'Canceled'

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

export interface DashboardNavItem {
  id: string
  label: string
  href: string
  icon: LucideIcon
}

export interface DonationRequestItem {
  id: string
  recipientName: string
  hospitalName: string
  district: string
  upazila: string
  bloodGroup: string
  donationDate: string
  donationTime: string
  status: DonationRequestStatus
  requesterName?: string
  donorName?: string
}

export interface ManagedUserItem {
  id: string
  name: string
  email: string
  avatar?: string | null
  role: DashboardRole
  status: AccountStatus
  bloodGroup?: string | null
}
