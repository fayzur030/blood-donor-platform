import { describe, expect, it } from 'vitest'

import { getNormalDonationRequestSchema } from './normal-donation-request.schema'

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
  requestMessage: 'Please help.',
}

describe('normalDonationRequestSchema', () => {
  it('accepts normal request fields', () => {
    expect(getNormalDonationRequestSchema().safeParse(validValues).success).toBe(
      true
    )
  })

  it('requires contact information', () => {
    const result = getNormalDonationRequestSchema().safeParse({
      ...validValues,
      contactInfo: '',
    })

    expect(result.success).toBe(false)
    expect(result.error?.issues[0].path).toEqual(['contactInfo'])
  })
})
