import { API_BASE_URL } from '@/config/env'
import { requestJson } from '@/lib/api-request'
import type {
  AdminUsersPage,
  GetAllUsersParams,
  ManagedUserItem,
} from '@/types/admin'
import type { AccountStatus, DashboardRole } from '@/types/user'

const ADMIN_USERS_API_URL = `${API_BASE_URL}/admin/users`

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

export async function getAllUsers(
  params: GetAllUsersParams = {},
  signal?: AbortSignal
): Promise<AdminUsersPage> {
  const searchParams = new URLSearchParams()

  if (params.status) searchParams.set('status', params.status)
  if (params.search?.trim()) searchParams.set('search', params.search.trim())
  if (params.page) searchParams.set('page', String(params.page))
  if (params.limit) searchParams.set('limit', String(params.limit))

  const query = searchParams.toString()
  const data = await requestJson<AdminUsersPage>(
    `${ADMIN_USERS_API_URL}${query ? `?${query}` : ''}`,
    {
      method: 'GET',
      credentials: 'include',
      signal,
    },
    'Users could not be loaded. Please try again.',
    AdminUserApiError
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
  const data = await requestJson<ManagedUserItem>(
    `${ADMIN_USERS_API_URL}/${encodeURIComponent(userId)}/status`,
    {
      method: 'PATCH',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ status }),
    },
    'User status could not be updated. Please try again.',
    AdminUserApiError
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
  const data = await requestJson<ManagedUserItem>(
    `${ADMIN_USERS_API_URL}/${encodeURIComponent(userId)}/role`,
    {
      method: 'PATCH',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ role }),
    },
    'User role could not be updated. Please try again.',
    AdminUserApiError
  )

  if (!data) {
    throw new AdminUserApiError(
      'User role could not be updated. Please try again.',
      500
    )
  }

  return data
}
