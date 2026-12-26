import { beforeEach, describe, expect, it, vi } from 'vitest'

import { ProfileApiError, updateOwnProfile } from './profile'

const mocks = vi.hoisted(() => ({
  requestJson: vi.fn(),
}))

vi.mock('@/lib/api-request', () => ({
  requestJson: mocks.requestJson,
}))

describe('updateOwnProfile', () => {
  beforeEach(() => {
    mocks.requestJson.mockReset()
  })

  it('sends only Mongoose-owned profile fields to the Express API', async () => {
    const profile = {
      name: 'Test User',
      avatar: 'https://example.com/avatar.png',
      bloodGroup: 'A+',
      district: 'Bagerhat',
      upazila: 'Bagerhat Sadar',
      searchVisible: true,
      role: 'donor' as const,
      status: 'active' as const,
    }
    mocks.requestJson.mockResolvedValue(profile)

    const result = await updateOwnProfile({
      avatar: 'https://example.com/avatar.png',
      district: 'Bagerhat',
      upazila: 'Bagerhat Sadar',
      searchVisible: true,
    })

    expect(result).toEqual(profile)
    expect(mocks.requestJson).toHaveBeenCalledWith(
      expect.stringContaining('/users/profile'),
      {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          avatar: 'https://example.com/avatar.png',
          district: 'Bagerhat',
          upazila: 'Bagerhat Sadar',
          searchVisible: true,
        }),
      },
      'Profile could not be updated. Please try again.',
      ProfileApiError,
      true,
      true
    )
  })
})
