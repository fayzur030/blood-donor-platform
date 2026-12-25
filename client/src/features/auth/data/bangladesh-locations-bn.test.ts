import { describe, expect, it } from 'vitest'

import { BANGLADESH_DISTRICTS } from './bangladesh-locations'
import {
  BANGLADESH_DISTRICT_LABELS_BN,
  BANGLADESH_UPAZILA_LABELS_BN,
  getDistrictDisplayName,
  getUpazilaDisplayName,
} from './bangladesh-locations-bn'

const canonicalDistricts = BANGLADESH_DISTRICTS.map((item) => item.name)
const canonicalUpazilas = [
  ...new Set(
    BANGLADESH_DISTRICTS.flatMap((item) => item.upazilas)
  ),
]

function expectBengaliLabel(value: string | undefined) {
  expect(value).toBeTruthy()
  expect(value).not.toBe('')
  expect(value).toMatch(/[\u0980-\u09FF]/)
}

describe('Bangladesh location display labels', () => {
  it('keeps the canonical district data in English', () => {
    expect(canonicalDistricts).toHaveLength(64)
    expect(new Set(canonicalDistricts).size).toBe(64)
    expect(BANGLADESH_DISTRICTS.find((item) => item.name === 'Dhaka')?.name).toBe(
      'Dhaka'
    )
    expect(
      BANGLADESH_DISTRICTS.find((item) => item.name === "Cox's Bazar")?.name
    ).toBe("Cox's Bazar")
  })

  it('covers every canonical district with a Bengali label and no extras', () => {
    const missing = canonicalDistricts.filter(
      (district) => !(district in BANGLADESH_DISTRICT_LABELS_BN)
    )
    const extra = Object.keys(BANGLADESH_DISTRICT_LABELS_BN).filter(
      (district) => !canonicalDistricts.includes(district)
    )

    expect(missing).toEqual([])
    expect(extra).toEqual([])

    for (const district of canonicalDistricts) {
      expectBengaliLabel(BANGLADESH_DISTRICT_LABELS_BN[district])
    }
  })

  it('covers every canonical upazila with a Bengali label and no extras', () => {
    const missing = canonicalUpazilas.filter(
      (upazila) => !(upazila in BANGLADESH_UPAZILA_LABELS_BN)
    )
    const extra = Object.keys(BANGLADESH_UPAZILA_LABELS_BN).filter(
      (upazila) => !canonicalUpazilas.includes(upazila)
    )

    expect(missing).toEqual([])
    expect(extra).toEqual([])

    for (const upazila of canonicalUpazilas) {
      expectBengaliLabel(BANGLADESH_UPAZILA_LABELS_BN[upazila])
    }
  })

  it('returns display labels without changing canonical values', () => {
    expect(getDistrictDisplayName('Dhaka', 'en')).toBe('Dhaka')
    expect(getDistrictDisplayName('Dhaka', 'bn')).toBe('ঢাকা')
    expect(getDistrictDisplayName("Cox's Bazar", 'bn')).toBe('কক্সবাজার')

    expect(getUpazilaDisplayName('Savar', 'en')).toBe('Savar')
    expect(getUpazilaDisplayName('Savar', 'bn')).toBe('সাভার')
    expect(getUpazilaDisplayName('Nesarabad (Swarupkati)', 'bn')).toBe(
      'নেছারাবাদ (স্বরূপকাঠি)'
    )

    expect(getDistrictDisplayName('Unknown District', 'bn')).toBe(
      'Unknown District'
    )
    expect(getUpazilaDisplayName('Unknown Upazila', 'bn')).toBe(
      'Unknown Upazila'
    )

    expect(BANGLADESH_DISTRICTS.find((item) => item.name === 'Dhaka')?.name).toBe(
      'Dhaka'
    )
    expect(
      BANGLADESH_DISTRICTS.find((item) => item.name === 'Dhaka')?.upazilas
    ).toContain('Savar')
  })
})
