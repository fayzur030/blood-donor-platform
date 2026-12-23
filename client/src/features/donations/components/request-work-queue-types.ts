import type { ReactNode } from 'react'

import type { Pagination } from '@/types/api'
import type {
  DonationRequestApiStatus,
  DonationRequestRecord,
  DonationRequestStatus,
} from '@/types/donation'
import { BLOOD_GROUPS } from '@/lib/blood-groups'

export type StatusFilter = 'All' | DonationRequestStatus
export type BloodGroupFilter = 'All' | (typeof BLOOD_GROUPS)[number]

export interface StatusUpdateState {
  id: string
  status: DonationRequestApiStatus
}

export interface PendingStatusChange {
  request: DonationRequestRecord
  status: DonationRequestApiStatus
}

export type RequestWorkQueueVariant = 'dashboard' | 'all-requests'
export type AllRequestsRole = 'admin' | 'volunteer'

export interface RequestWorkQueueProps {
  title?: string
  description?: string
  pageSize?: number
  onStatusChanged?: () => void
  variant?: RequestWorkQueueVariant
  role?: AllRequestsRole
  showFilters?: boolean
  showPagination?: boolean
  headerAction?: ReactNode
}

export interface RequestWorkQueuePaginationProps {
  page: number
  pagination: Pagination
  isLoading: boolean
  startItem: number
  endItem: number
  onPageChange: (page: number) => void
  animated?: boolean
}
