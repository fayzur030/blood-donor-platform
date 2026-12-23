import { BLOOD_GROUPS } from '@shared/bangladesh-locations'
import type { BloodGroup } from '@/types/user'

export { BLOOD_GROUPS, type BloodGroup }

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

export function formatBloodGroup(value: string): string {
  // Use the typographic minus sign for negative blood groups.
  return value.replace(/-/g, '\u2212')
}

export function getBloodGroupAccessibleLabel(value: string): string {
  const normalized = value.trim().toUpperCase()
  return (
    BLOOD_GROUP_SPOKEN_LABELS[normalized as BloodGroup] ??
    formatBloodGroup(value)
  )
}

export function isBloodGroup(value: unknown): value is BloodGroup {
  return (
    typeof value === 'string' &&
    (BLOOD_GROUPS as readonly string[]).includes(value)
  )
}
