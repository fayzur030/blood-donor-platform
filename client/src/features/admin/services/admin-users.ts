import { API_BASE_URL } from '@/config/env'
import { apiFetch } from '@/lib/api'
import type {
  AccountStatus,
  DashboardRole,
  ManagedUserItem,
} from '@/features/dashboards/types'

const ADMIN_USERS_API_URL = `${API_BASE_URL.replace(/\/$/, '')}/admin/users`

export interface AdminUsersPagination {
  page: number
  limit: number
  total: number
  totalPages: number
}

export interface AdminUsersPage extends AdminUsersPagination {
  users: ManagedUserItem[]
}

export interface GetAllUsersParams {
  status?: AccountStatus
  page?: number
  limit?: number
}

interface ApiResponse<T> {
  success: boolean
  message?: string
  errors?: Record<string, string>
  data?: T
}

export class AdminUserApiError extends Error {
  constructor(
    message: string,
    readonly statusCode: number,
    readonly fieldErrors?: Record<string, string>
  ) {
    super(message)
    this.name = 'AdminUserApiError'
  }
}

async function requestData<T>(
  url: string,
  options: RequestInit,
  fallbackMessage: string
): Promise<T> {
  const response = await apiFetch(url, options)
  const result = (await response
    .json()
    .catch(() => null)) as ApiResponse<T> | null

  if (!response.ok || !result?.success) {
    throw new AdminUserApiError(
      result?.message ?? fallbackMessage,
      response.status,
      result?.errors
    )
  }

  return result.data as T
}

export async function getAllUsers(
  params: GetAllUsersParams = {},
  signal?: AbortSignal
): Promise<AdminUsersPage> {
  const searchParams = new URLSearchParams()

  if (params.status) searchParams.set('status', params.status)
  if (params.page) searchParams.set('page', String(params.page))
  if (params.limit) searchParams.set('limit', String(params.limit))

  const query = searchParams.toString()
  const data = await requestData<AdminUsersPage>(
    `${ADMIN_USERS_API_URL}${query ? `?${query}` : ''}`,
    {
      method: 'GET',
      credentials: 'include',
      signal,
    },
    'Users could not be loaded. Please try again.'
  )

  return (
    data ?? {
      users: [],
      total: 0,
      page: 1,
      limit: 10,
      totalPages: 1,
    }
  )
}

export async function updateUserStatus(
  userId: string,
  status: AccountStatus
): Promise<ManagedUserItem> {
  const data = await requestData<ManagedUserItem>(
    `${ADMIN_USERS_API_URL}/${encodeURIComponent(userId)}/status`,
    {
      method: 'PATCH',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ status }),
    },
    'User status could not be updated. Please try again.'
  )

  if (!data) {
    throw new AdminUserApiError(
      'User status could not be updated. Please try again.',
      500
    )
  }

  return data
}

export async function updateUserRole(
  userId: string,
  role: DashboardRole
): Promise<ManagedUserItem> {
  const data = await requestData<ManagedUserItem>(
    `${ADMIN_USERS_API_URL}/${encodeURIComponent(userId)}/role`,
    {
      method: 'PATCH',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ role }),
    },
    'User role could not be updated. Please try again.'
  )

  if (!data) {
    throw new AdminUserApiError(
      'User role could not be updated. Please try again.',
      500
    )
  }

  return data
}
