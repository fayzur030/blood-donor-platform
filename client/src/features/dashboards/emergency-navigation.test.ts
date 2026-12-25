import { describe, expect, it } from 'vitest'

import { NAV_LINKS } from '@/components/layout/navbar/nav-config'
import { messagesByLocale } from '@/i18n/messages'
import { DASHBOARD_NAV_BY_ROLE } from './nav-config'
import type { DashboardRole } from '@/types/user'

describe('emergency request navigation', () => {
  it('is available in the public navbar', () => {
    expect(
      NAV_LINKS.some((link) => link.href === '/emergency-requests')
    ).toBe(true)
  })

  it.each<DashboardRole>(['donor', 'volunteer', 'admin'])(
    'is available for the %s dashboard role',
    (role) => {
      expect(
        DASHBOARD_NAV_BY_ROLE[role].some(
          (item) => item.href === '/emergency-requests'
        )
      ).toBe(true)
    }
  )

  it('has English and Bengali translations', () => {
    expect(messagesByLocale.en.EmergencyRequests.title).toBe(
      'Emergency Blood Requests'
    )
    expect(messagesByLocale.bn.EmergencyRequests.title).toBe(
      'জরুরি রক্তের অনুরোধ'
    )
  })
})
