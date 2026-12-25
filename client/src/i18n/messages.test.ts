import { describe, expect, it } from 'vitest'

import bn from '../../messages/bn.json'
import en from '../../messages/en.json'
import { messagesByLocale } from './messages'
import { createAppTranslator } from './translate'

type MessageTree = {
  [key: string]: string | MessageTree
}

function isMessageTree(value: unknown): value is MessageTree {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function flattenMessages(
  messages: MessageTree,
  prefix = ''
): Record<string, string> {
  const flattened: Record<string, string> = {}

  for (const [key, value] of Object.entries(messages)) {
    const path = prefix ? `${prefix}.${key}` : key

    if (typeof value === 'string') {
      flattened[path] = value
    } else if (isMessageTree(value)) {
      Object.assign(flattened, flattenMessages(value, path))
    } else {
      throw new Error(`Invalid translation value at "${path}"`)
    }
  }

  return flattened
}

function getPlaceholders(message: string): string[] {
  return [...message.matchAll(/\{([a-zA-Z0-9_]+)\}/g)]
    .map((match) => match[1])
    .sort()
}

const enMessages = flattenMessages(en as MessageTree)
const bnMessages = flattenMessages(bn as MessageTree)

const REQUIRED_KEYS = [
  'Common.actions.save',
  'Common.actions.cancel',
  'Common.actions.edit',
  'Common.actions.delete',
  'Common.actions.search',
  'Common.actions.back',
  'Common.loading.default',
  'Common.errors.generic',
  'Common.errors.network',
  'Common.errors.notFound',
  'Common.errors.unauthorized',
  'Common.empty.default',
  'Common.success.saved',
  'Common.success.created',
  'Common.success.updated',
  'Common.success.deleted',
  'Navigation.home',
  'Navigation.findDonor',
  'Navigation.bloodRequests',
  'Navigation.dashboard',
  'Navigation.topBarTagline',
  'Navigation.profile',
  'Navigation.login',
  'Navigation.register',
  'Navigation.logout',
  'Auth.login.title',
  'Auth.login.subtitle',
  'Auth.login.submit',
  'Auth.register.title',
  'Auth.register.subtitle',
  'Auth.register.submit',
  'Auth.errors.loginFailed',
  'Auth.errors.registerFailed',
  'Dashboard.title',
  'Dashboard.welcome',
  'Dashboard.myDonationRequests',
  'Dashboard.createDonationRequest',
  'Dashboard.allDonationRequests',
  'Dashboard.allUsers',
  'Dashboard.funding',
  'Dashboard.fundingHistory',
  'Dashboard.roles.donor',
  'Dashboard.roles.volunteer',
  'Dashboard.roles.admin',
  'Forms.labels.fullName',
  'Forms.labels.email',
  'Forms.labels.password',
  'Forms.labels.bloodGroup',
  'Forms.labels.district',
  'Forms.labels.upazila',
  'Forms.validation.required',
  'Forms.validation.invalidEmail',
  'Forms.validation.passwordMinLength',
  'Forms.validation.passwordMismatch',
  'Status.user.active',
  'Status.user.blocked',
  'Status.donationRequest.pending',
  'Status.donationRequest.inprogress',
  'Status.donationRequest.done',
  'Status.donationRequest.canceled',
  'Status.funding.pending',
  'Status.funding.completed',
  'Status.funding.canceled',
  'Status.funding.failed',
  'LanguageSwitcher.label',
  'LanguageSwitcher.triggerLabel',
  'Metadata.site.description',
  'Metadata.site.socialDescription',
  'Metadata.login.title',
  'Metadata.login.description',
  'Metadata.register.title',
  'Metadata.register.description',
  'NotFound.eyebrow',
  'NotFound.title',
  'NotFound.description',
  'NotFound.backHome',
  'NotFound.exploreRequests',
  'Home.hero.titleLine1',
  'Home.hero.description',
  'Home.hero.findDonors',
  'Home.marquee.phraseOne',
  'Home.featured.title',
  'Home.publicRequests.title',
  'Home.commitment.title',
  'Home.why.title',
  'Home.facts.titleSr',
  'Home.how.title',
  'DonorSearch.title',
  'DonorSearch.search',
  'DonorSearch.noResultsTitle',
  'DonorDetails.publicInfo',
  'DonorDetails.findDonor',
  'DonationRequests.title',
  'DonationRequests.card.viewDetails',
  'DonationRequestDetails.title',
  'DonationRequestDetails.confirmDonation',
  'Footer.description',
  'Footer.quickLinks',
  'Footer.ctaTitle',
  'Footer.copyright',
  'Theme.change',
  'Theme.light',
  'Common.brand.tagline',
]

describe('translation catalogs', () => {
  it('has identical keys in English and Bengali', () => {
    const enKeys = Object.keys(enMessages).sort()
    const bnKeys = Object.keys(bnMessages).sort()

    expect({
      missingInBengali: enKeys.filter((key) => !bnKeys.includes(key)),
      extraInBengali: bnKeys.filter((key) => !enKeys.includes(key)),
    }).toEqual({
      missingInBengali: [],
      extraInBengali: [],
    })
  })

  it('includes all required common, auth, dashboard, form, and status keys', () => {
    expect(
      REQUIRED_KEYS.filter((key) => !(key in enMessages))
    ).toEqual([])
    expect(
      REQUIRED_KEYS.filter((key) => !(key in bnMessages))
    ).toEqual([])
  })

  it('has non-empty translations with matching interpolation placeholders', () => {
    for (const key of Object.keys(enMessages)) {
      expect(enMessages[key].trim()).not.toBe('')
      expect(bnMessages[key].trim()).not.toBe('')
      expect(getPlaceholders(bnMessages[key])).toEqual(
        getPlaceholders(enMessages[key])
      )
    }
  })

  it('provides real Bengali translations for core labels', () => {
    expect(bnMessages['Common.actions.save']).toBe('সংরক্ষণ')
    expect(bnMessages['Navigation.dashboard']).toBe('ড্যাশবোর্ড')
    expect(bnMessages['Forms.labels.bloodGroup']).toBe('রক্তের গ্রুপ')
    expect(bnMessages['Status.donationRequest.inprogress']).toBe('চলমান')
    expect(bnMessages['Status.funding.failed']).toBe('ব্যর্থ')
  })
})

describe('translation utilities', () => {
  it('returns messages from the shared locale configuration', () => {
    expect(messagesByLocale.en).toEqual(en)
    expect(messagesByLocale.bn).toEqual(bn)
  })

  it('creates translated messages for English and Bengali', () => {
    expect(createAppTranslator('en')('Common.actions.save')).toBe('Save')
    expect(createAppTranslator('bn')('Common.actions.save')).toBe('সংরক্ষণ')
    expect(
      createAppTranslator('en')('Dashboard.welcome', { name: 'Amina' })
    ).toBe('Welcome back, Amina')
    expect(
      createAppTranslator('bn')('Dashboard.welcome', { name: 'আমিনা' })
    ).toBe('স্বাগতম, আমিনা')
    expect(
      createAppTranslator('bn')('Status.donationRequest.inprogress')
    ).toBe('চলমান')
    expect(createAppTranslator('en')('LanguageSwitcher.label')).toBe(
      'Language'
    )
    expect(createAppTranslator('bn')('LanguageSwitcher.label')).toBe('ভাষা')
    expect(
      createAppTranslator('en')('LanguageSwitcher.triggerLabel', {
        language: 'English (EN)',
      })
    ).toBe('Change language. Current language: English (EN)')
    expect(
      createAppTranslator('bn')('LanguageSwitcher.triggerLabel', {
        language: 'বাংলা (BN)',
      })
    ).toBe('ভাষা পরিবর্তন করুন। বর্তমান ভাষা: বাংলা (BN)')
  })
})
