import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { API_BASE_URL } from '@/config/env'
import type { DonorSearchResult } from '@/types/donor'
import { getPublicDonor, searchDonors } from './donors'

const donorId = '507f1f77bcf86cd799439030'
const donor: DonorSearchResult = {
  id: donorId,
  name: 'Private Donor',
  avatar: null,
  bloodGroup: 'B+',
  district: 'Dhaka',
  upazila: 'Savar',
}

const { mockToken } = vi.hoisted(() => ({
  mockToken: vi.fn(),
}))

vi.mock('@/lib/auth-client', () => ({
  authClient: { token: mockToken },
}))

function createDonorResponse() {
  return new Response(
    JSON.stringify({
      success: true,
      data: { donor },
    }),
    {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    }
  )
}

describe('getPublicDonor', () => {
  const fetchMock = vi.fn()

  beforeEach(() => {
    fetchMock.mockReset()
    mockToken.mockReset()
    mockToken.mockResolvedValue({ data: { token: 'jwt-token' } })
    vi.stubGlobal('fetch', fetchMock)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('forwards the session cookie when loading a donor profile', async () => {
    fetchMock.mockResolvedValue(createDonorResponse())

    const result = await getPublicDonor(donorId, {
      cookie: 'better-auth.session_token=test-session',
    })

    expect(result).toEqual(donor)
    expect(fetchMock).toHaveBeenCalledWith(
      `${API_BASE_URL}/donors/${donorId}`,
      expect.objectContaining({
        method: 'GET',
        cache: 'no-store',
        headers: { cookie: 'better-auth.session_token=test-session' },
      })
    )
  })

  it('keeps anonymous donor profile requests cookie-free', async () => {
    fetchMock.mockResolvedValue(createDonorResponse())

    await getPublicDonor(donorId)

    const options = fetchMock.mock.calls[0]?.[1] as RequestInit
    expect(options.headers).toBeUndefined()
  })

  it('searches donors with the authenticated admin session', async () => {
    fetchMock.mockResolvedValue(
      new Response(
        JSON.stringify({
          success: true,
          data: { donors: [donor] },
        }),
        {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }
      )
    )

    const result = await searchDonors({
      bloodGroup: 'B+',
      district: 'Dhaka',
      upazila: 'Savar',
    })

    expect(result).toEqual([donor])
    expect(fetchMock).toHaveBeenCalledWith(
      `${API_BASE_URL}/donors/search?bloodGroup=B%2B&district=Dhaka&upazila=Savar`,
      expect.objectContaining({
        method: 'GET',
        cache: 'no-store',
        credentials: 'include',
      })
    )
    const options = fetchMock.mock.calls[0]?.[1] as RequestInit
    expect(new Headers(options.headers).get('Authorization')).toBe(
      'Bearer jwt-token'
    )
  })
})
