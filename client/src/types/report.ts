export type ReportTargetType = 'donor_profile' | 'donation_request'

export type ReportReason =
  | 'spam'
  | 'inaccurate_information'
  | 'inappropriate_behavior'
  | 'other'

export type ReportStatus = 'pending' | 'reviewed' | 'resolved' | 'dismissed'

export interface CreateReportInput {
  targetType: ReportTargetType
  targetId: string
  reason: ReportReason
  details?: string
}

export interface CreatedReport {
  id: string
  status: ReportStatus
  createdAt: string | null
}

export interface AdminReport {
  id: string
  targetType: ReportTargetType
  targetId: string
  reason: ReportReason
  details: string | null
  status: ReportStatus
  createdAt: string | null
  updatedAt: string | null
  reporter: {
    id: string
    name: string
    email: string
  }
}

export interface AdminReportsPage {
  reports: AdminReport[]
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

export interface AdminReportsQuery {
  status?: ReportStatus
  targetType?: ReportTargetType
  page?: number
  limit?: number
}
