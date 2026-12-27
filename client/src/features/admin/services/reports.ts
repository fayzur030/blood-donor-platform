import { API_BASE_URL } from '@/config/env'
import { requestJson } from '@/lib/api-request'
import {
  type AdminReportsPage,
  type AdminReportsQuery,
  type AdminReport,
  type CreateReportInput,
  type CreatedReport,
  type ReportStatus,
} from '@/types/report'

const REPORTS_API_URL = `${API_BASE_URL}/reports`
const ADMIN_REPORTS_API_URL = `${API_BASE_URL}/admin/reports`

export class ReportApiError extends Error {
  constructor(
    message: string,
    readonly statusCode: number,
    readonly fieldErrors?: Record<string, string>
  ) {
    super(message)
    this.name = 'ReportApiError'
  }
}

export async function submitReport(
  input: CreateReportInput
): Promise<CreatedReport> {
  const data = await requestJson<{ report: CreatedReport }>(
    REPORTS_API_URL,
    {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    },
    'Report could not be submitted. Please try again.',
    ReportApiError,
    true,
    true
  )

  return data.report
}

export async function getAdminReports(
  params: AdminReportsQuery = {},
  signal?: AbortSignal
): Promise<AdminReportsPage> {
  const searchParams = new URLSearchParams()

  if (params.status) searchParams.set('status', params.status)
  if (params.targetType) searchParams.set('targetType', params.targetType)
  if (params.page) searchParams.set('page', String(params.page))
  if (params.limit) searchParams.set('limit', String(params.limit))

  const query = searchParams.toString()
  const data = await requestJson<AdminReportsPage>(
    `${ADMIN_REPORTS_API_URL}${query ? `?${query}` : ''}`,
    { method: 'GET', credentials: 'include', signal },
    'Reports could not be loaded. Please try again.',
    ReportApiError,
    true,
    true
  )

  return data
}

export async function updateReportStatus(
  id: string,
  status: ReportStatus
): Promise<AdminReport> {
  const data = await requestJson<{ report: AdminReport }>(
    `${ADMIN_REPORTS_API_URL}/${encodeURIComponent(id)}/status`,
    {
      method: 'PATCH',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    },
    'Report status could not be updated. Please try again.',
    ReportApiError,
    true,
    true
  )

  return data.report
}
