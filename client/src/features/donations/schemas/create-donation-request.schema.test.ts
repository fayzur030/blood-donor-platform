import { describe, expect, it } from 'vitest'

import { getCreateDonationRequestSchema } from './create-donation-request.schema'

const validValues = {
  recipientName: 'Patient One',
  bloodGroup: 'A+',
  district: 'Bagerhat',
  upazila: 'Bagerhat Sadar',
  hospitalName: 'Test Hospital',
  fullAddress: 'Test Address',
  donationDate: '2030-01-01',
  donationTime: '10:30',
  requestMessage: 'Please help.',
  requestType: 'normal' as const,
  urgencyLevel: 'normal' as const,
  expiresAt: '',
}

describe('createDonationRequestSchema', () => {
  it('allows normal requests without an expiration', () => {
    const result = getCreateDonationRequestSchema().safeParse(validValues)

    expect(result.success).toBe(true)
  })

  it('requires a future expiration for emergency requests', () => {
    const schema = getCreateDonationRequestSchema()
    const missingExpiration = schema.safeParse({
      ...validValues,
      requestType: 'emergency',
      urgencyLevel: 'urgent',
    })

    expect(missingExpiration.success).toBe(false)
    expect(missingExpiration.error?.issues[0].path).toEqual(['expiresAt'])

    const pastExpiration = schema.safeParse({
      ...validValues,
      requestType: 'emergency',
      urgencyLevel: 'critical',
      expiresAt: '2020-01-01T10:00',
    })

    expect(pastExpiration.success).toBe(false)
    expect(pastExpiration.error?.issues[0].path).toEqual(['expiresAt'])
  })
})
