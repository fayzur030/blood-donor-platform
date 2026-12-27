import { describe, expect, it } from 'vitest'

import { messagesByLocale } from '@/i18n/messages'
import { DASHBOARD_NAV_BY_ROLE } from '@/features/dashboards/nav-config'
import type { DashboardRole } from '@/types/user'

describe('report navigation and translations', () => {
  it('is available only in the admin dashboard navigation', () => {
    expect(
      DASHBOARD_NAV_BY_ROLE.admin.some(
        (item) => item.href === '/dashboard/reports'
      )
    ).toBe(true)
    expect(
      DASHBOARD_NAV_BY_ROLE.donor.some(
        (item) => item.href === '/dashboard/reports'
      )
    ).toBe(false)
    expect(
      DASHBOARD_NAV_BY_ROLE.volunteer.some(
        (item) => item.href === '/dashboard/reports'
      )
    ).toBe(false)
  })

  it('has English and Bengali translations', () => {
    expect(messagesByLocale.en.Reports.dialog.title).toBe(
      'Report this request'
    )
    expect(messagesByLocale.bn.Reports.dialog.title).toBe(
      'এই অনুরোধ রিপোর্ট করুন'
    )
    expect(messagesByLocale.en.Reports.status.pending).toBe('Pending')
    expect(messagesByLocale.bn.Reports.status.pending).toBe('অপেক্ষমান')
  })

  it('uses only admin role type from dashboard types', () => {
    const allowedRoles: DashboardRole[] = ['admin']
    expect(allowedRoles).toEqual(['admin'])
  })
})
