import { describe, expect, it } from 'vitest'

import { getEmergencyDonationRequestSchema } from './emergency-donation-request.schema'

const validValues = {
  recipientName: 'Patient One',
  bloodGroup: 'A+',
  district: 'Bagerhat',
  upazila: 'Bagerhat Sadar',
  hospitalName: 'Test Hospital',
  fullAddress: 'Test Address',
  donationDate: '2030-01-01',
  donationTime: '10:30',
  contactInfo: '01700000000',
  requestMessage: 'Urgent help needed.',
  requiredUnits: 2,
  urgencyLevel: 'urgent' as const,
  expiresAt: '2030-01-01T12:00',
}

describe('emergencyDonationRequestSchema', () => {
  it('accepts valid emergency request fields', () => {
    expect(
      getEmergencyDonationRequestSchema().safeParse(validValues).success
    ).toBe(true)
  })

  it('requires a positive integer for required units', () => {
    const result = getEmergencyDonationRequestSchema().safeParse({
      ...validValues,
      requiredUnits: 1.5,
    })

    expect(result.success).toBe(false)
    expect(result.error?.issues[0].path).toEqual(['requiredUnits'])
  })

  it('rejects a past expiration', () => {
    const result = getEmergencyDonationRequestSchema().safeParse({
      ...validValues,
      expiresAt: '2020-01-01T10:00',
    })

    expect(result.success).toBe(false)
    expect(result.error?.issues[0].path).toEqual(['expiresAt'])
  })
})
