import { describe, expect, it } from 'vitest'

import { messagesByLocale } from './messages'
import {
  getAuthPageMetadata,
  getPageMetadata,
  getRootMetadata,
  type PageMetadataKey,
} from './metadata'

const PAGE_KEYS: PageMetadataKey[] = [
  'home',
  'search',
  'donationRequests',
  'donationRequestDetails',
  'emergencyRequests',
  'emergencyRequestDetails',
  'donorDetails',
  'dashboard',
  'profile',
  'myDonationRequests',
  'createDonationRequest',
  'createEmergencyRequest',
  'allDonationRequests',
  'allUsers',
  'reports',
  'funding',
  'fundingHistory',
  'fundingSuccess',
  'fundingCanceled',
]

describe('localized metadata', () => {
  it('builds root metadata for English and Bengali', () => {
    const enMetadata = getRootMetadata('en')
    const bnMetadata = getRootMetadata('bn')

    expect(enMetadata).toMatchObject({
      applicationName: 'RoktoBondhu',
      title: {
        default: 'RoktoBondhu',
        template: '%s | RoktoBondhu',
      },
      description: messagesByLocale.en.Metadata.site.description,
    })
    expect(bnMetadata).toMatchObject({
      applicationName: 'RoktoBondhu',
      title: {
        default: 'RoktoBondhu',
        template: '%s | RoktoBondhu',
      },
      description: messagesByLocale.bn.Metadata.site.description,
    })
    expect(bnMetadata.description).not.toBe(enMetadata.description)
  })

  it('localizes login and register page metadata', () => {
    expect(getAuthPageMetadata('en', 'login')).toMatchObject({
      title: messagesByLocale.en.Metadata.login.title,
      description: messagesByLocale.en.Metadata.login.description,
      alternates: {
        canonical: '/en/login',
        languages: { en: '/en/login', bn: '/bn/login' },
      },
    })
    expect(getAuthPageMetadata('bn', 'login')).toMatchObject({
      title: messagesByLocale.bn.Metadata.login.title,
      description: messagesByLocale.bn.Metadata.login.description,
      alternates: { canonical: '/bn/login' },
    })
    expect(getAuthPageMetadata('en', 'register')).toMatchObject({
      title: messagesByLocale.en.Metadata.register.title,
      description: messagesByLocale.en.Metadata.register.description,
      alternates: { canonical: '/en/register' },
    })
    expect(getAuthPageMetadata('bn', 'register')).toMatchObject({
      title: messagesByLocale.bn.Metadata.register.title,
      description: messagesByLocale.bn.Metadata.register.description,
      alternates: { canonical: '/bn/register' },
    })
  })

  it('builds unique localized metadata for every page', () => {
    const enTitles = new Set<string>()
    const bnTitles = new Set<string>()
    const enDescriptions = new Set<string>()
    const bnDescriptions = new Set<string>()

    for (const page of PAGE_KEYS) {
      const enMetadata = getPageMetadata('en', page)
      const bnMetadata = getPageMetadata('bn', page)

      expect(enMetadata.title).toBeTruthy()
      expect(enMetadata.description).toBeTruthy()
      expect(bnMetadata.title).toBeTruthy()
      expect(bnMetadata.description).toBeTruthy()
      expect(enMetadata.title).not.toBe(bnMetadata.title)
      expect(enMetadata.description).not.toBe(bnMetadata.description)
      expect(enMetadata.openGraph).toBeTruthy()
      expect(enMetadata.twitter).toBeTruthy()
      expect(enMetadata.alternates?.canonical).toContain('/en')

      enTitles.add(String(enMetadata.title))
      bnTitles.add(String(bnMetadata.title))
      enDescriptions.add(String(enMetadata.description))
      bnDescriptions.add(String(bnMetadata.description))
    }

    expect(enTitles.size).toBe(PAGE_KEYS.length)
    expect(bnTitles.size).toBe(PAGE_KEYS.length)
    expect(enDescriptions.size).toBe(PAGE_KEYS.length)
    expect(bnDescriptions.size).toBe(PAGE_KEYS.length)
  })
})
