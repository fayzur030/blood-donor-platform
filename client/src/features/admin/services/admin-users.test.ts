import { beforeEach, describe, expect, it, vi } from 'vitest'

import { API_BASE_URL } from '@/config/env'
import { getAllUsers } from './admin-users'

const mocks = vi.hoisted(() => ({
  requestJson: vi.fn(),
}))

vi.mock('@/lib/api-request', () => ({
  requestJson: mocks.requestJson,
}))

describe('admin users API service', () => {
  beforeEach(() => {
    mocks.requestJson.mockReset()
  })

  it('sends search and pagination filters to the admin users endpoint', async () => {
    const response = {
      users: [
        {
          id: 'auth-user-1',
          profileId: '507f1f77bcf86cd799439021',
          name: 'Hidden Donor',
          email: 'hidden@example.com',
          role: 'donor' as const,
          status: 'active' as const,
        },
      ],
      total: 1,
      page: 2,
      limit: 20,
      totalPages: 1,
    }
    mocks.requestJson.mockResolvedValue(response)

    await expect(
      getAllUsers({
        status: 'active',
        search: '  Hidden Donor  ',
        page: 2,
        limit: 20,
      })
    ).resolves.toEqual(response)

    const [url, options, fallbackMessage, ErrorClass] =
      mocks.requestJson.mock.calls[0] ?? []
    expect(url).toBe(
      `${API_BASE_URL}/admin/users?status=active&search=Hidden+Donor&page=2&limit=20`
    )
    expect(options).toEqual({
      method: 'GET',
      credentials: 'include',
      signal: undefined,
    })
    expect(fallbackMessage).toBe('Users could not be loaded. Please try again.')
    expect(ErrorClass.name).toBe('AdminUserApiError')
  })

  it('omits a blank search filter', async () => {
    mocks.requestJson.mockResolvedValue({
      users: [],
      total: 0,
      page: 1,
      limit: 10,
      totalPages: 1,
    })

    await getAllUsers({ search: '   ', page: 1, limit: 10 })

    expect(mocks.requestJson.mock.calls[0]?.[0]).toBe(
      `${API_BASE_URL}/admin/users?page=1&limit=10`
    )
  })
})
