import { BLOOD_GROUPS } from '@shared/bangladesh-locations'
import type { BloodGroup } from '@/types/user'

export { BLOOD_GROUPS, type BloodGroup }

import type { AppLocale } from '@/i18n/routing'

const BLOOD_GROUP_SPOKEN_LABELS: Record<BloodGroup, string> = {
  'A+': 'A positive',
  'A-': 'A negative',
  'B+': 'B positive',
  'B-': 'B negative',
  'AB+': 'AB positive',
  'AB-': 'AB negative',
  'O+': 'O positive',
  'O-': 'O negative',
}

const BLOOD_GROUP_SPOKEN_LABELS_BN: Record<BloodGroup, string> = {
  'A+': 'এ পজিটিভ',
  'A-': 'এ নেগেটিভ',
  'B+': 'বি পজিটিভ',
  'B-': 'বি নেগেটিভ',
  'AB+': 'এবি পজিটিভ',
  'AB-': 'এবি নেগেটিভ',
  'O+': 'ও পজিটিভ',
  'O-': 'ও নেগেটিভ',
}

export function formatBloodGroup(value: string): string {
  // Use the typographic minus sign for negative blood groups.
  return value.replace(/-/g, '\u2212')
}

export function getBloodGroupAccessibleLabel(
  value: string,
  locale: AppLocale = 'en'
): string {
  const normalized = value.trim().toUpperCase() as BloodGroup
  const labels =
    locale === 'bn' ? BLOOD_GROUP_SPOKEN_LABELS_BN : BLOOD_GROUP_SPOKEN_LABELS

  return labels[normalized] ?? formatBloodGroup(value)
}

export function isBloodGroup(value: unknown): value is BloodGroup {
  return (
    typeof value === 'string' &&
    (BLOOD_GROUPS as readonly string[]).includes(value)
  )
}
