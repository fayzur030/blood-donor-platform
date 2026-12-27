import type {Metadata} from 'next'

import type {AppLocale} from './routing'
import {createAppTranslator} from './translate'

const SITE_NAME = 'RoktoBondhu'
const FALLBACK_SITE_URL = 'https://rokto-bondhu-client.vercel.app'
const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL?.trim() || FALLBACK_SITE_URL
).replace(/\/+$/, '')

const PAGE_METADATA_KEYS = {
  home: {
    title: 'Metadata.home.title',
    description: 'Metadata.home.description',
    path: '/',
  },
  search: {
    title: 'Metadata.search.title',
    description: 'Metadata.search.description',
    path: '/search',
  },
  donationRequests: {
    title: 'Metadata.donationRequests.title',
    description: 'Metadata.donationRequests.description',
    path: '/donation-requests',
  },
  emergencyRequests: {
    title: 'Metadata.emergencyRequests.title',
    description: 'Metadata.emergencyRequests.description',
    path: '/emergency-requests',
  },
  emergencyRequestDetails: {
    title: 'Metadata.emergencyRequestDetails.title',
    description: 'Metadata.emergencyRequestDetails.description',
    path: '/emergency-requests',
  },
  donationRequestDetails: {
    title: 'Metadata.donationRequestDetails.title',
    description: 'Metadata.donationRequestDetails.description',
    path: '/donation-requests',
  },
  donorDetails: {
    title: 'Metadata.donorDetails.title',
    description: 'Metadata.donorDetails.description',
    path: '/donors',
  },
  dashboard: {
    title: 'Metadata.dashboard.title',
    description: 'Metadata.dashboard.description',
    path: '/dashboard',
  },
  profile: {
    title: 'Metadata.profile.title',
    description: 'Metadata.profile.description',
    path: '/dashboard/profile',
  },
  myDonationRequests: {
    title: 'Metadata.myDonationRequests.title',
    description: 'Metadata.myDonationRequests.description',
    path: '/dashboard/my-donation-requests',
  },
  createDonationRequest: {
    title: 'Metadata.createDonationRequest.title',
    description: 'Metadata.createDonationRequest.description',
    path: '/dashboard/create-donation-request',
  },
  createEmergencyRequest: {
    title: 'Metadata.createEmergencyRequest.title',
    description: 'Metadata.createEmergencyRequest.description',
    path: '/dashboard/create-emergency-request',
  },
  allDonationRequests: {
    title: 'Metadata.allDonationRequests.title',
    description: 'Metadata.allDonationRequests.description',
    path: '/dashboard/all-blood-donation-request',
  },
  allUsers: {
    title: 'Metadata.allUsers.title',
    description: 'Metadata.allUsers.description',
    path: '/dashboard/all-users',
  },
  reports: {
    title: 'Metadata.reports.title',
    description: 'Metadata.reports.description',
    path: '/dashboard/reports',
  },
  funding: {
    title: 'Metadata.funding.title',
    description: 'Metadata.funding.description',
    path: '/dashboard/funding',
  },
  fundingHistory: {
    title: 'Metadata.fundingHistory.title',
    description: 'Metadata.fundingHistory.description',
    path: '/dashboard/funding-history',
  },
  fundingSuccess: {
    title: 'Metadata.fundingSuccess.title',
    description: 'Metadata.fundingSuccess.description',
    path: '/dashboard/funding/success',
  },
  fundingCanceled: {
    title: 'Metadata.fundingCanceled.title',
    description: 'Metadata.fundingCanceled.description',
    path: '/dashboard/funding/canceled',
  },
} as const

export type PageMetadataKey = keyof typeof PAGE_METADATA_KEYS

function getLocalizedPath(locale: AppLocale, path: string): string {
  const suffix = path === '/' ? '' : path
  return `/${locale}${suffix}`
}

function getLanguageAlternates(path: string) {
  const suffix = path === '/' ? '' : path
  return {
    en: `/en${suffix}`,
    bn: `/bn${suffix}`,
    'x-default': `/en${suffix}`,
  }
}

function buildPageMetadata(
  locale: AppLocale,
  path: string,
  title: string,
  description: string
): Metadata {
  const localizedPath = getLocalizedPath(locale, path)

  return {
    title,
    description,
    alternates: {
      canonical: localizedPath,
      languages: getLanguageAlternates(path),
    },
    openGraph: {
      type: 'website',
      title,
      description,
      siteName: SITE_NAME,
      url: localizedPath,
      locale: locale === 'bn' ? 'bn_BD' : 'en_US',
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
    },
  }
}

export function getRootMetadata(locale: AppLocale): Metadata {
  const t = createAppTranslator(locale)
  const description = t('Metadata.site.description')
  const socialDescription = t('Metadata.site.socialDescription')

  return {
    metadataBase: new URL(SITE_URL),
    applicationName: SITE_NAME,
    title: {
      default: SITE_NAME,
      template: `%s | ${SITE_NAME}`,
    },
    description,
    openGraph: {
      type: 'website',
      title: SITE_NAME,
      description: socialDescription,
      siteName: SITE_NAME,
    },
    twitter: {
      card: 'summary_large_image',
      title: SITE_NAME,
      description: socialDescription,
    },
  }
}

export function getPageMetadata(
  locale: AppLocale,
  page: PageMetadataKey,
  path?: string
): Metadata {
  const t = createAppTranslator(locale)
  const config = PAGE_METADATA_KEYS[page]

  return buildPageMetadata(
    locale,
    path ?? config.path,
    t(config.title),
    t(config.description)
  )
}

export function getAuthPageMetadata(
  locale: AppLocale,
  page: 'login' | 'register'
): Metadata {
  const t = createAppTranslator(locale)
  const titleKey =
    page === 'login' ? 'Metadata.login.title' : 'Metadata.register.title'
  const descriptionKey =
    page === 'login'
      ? 'Metadata.login.description'
      : 'Metadata.register.description'
  const path = page === 'login' ? '/login' : '/register'

  return buildPageMetadata(
    locale,
    path,
    t(titleKey),
    t(descriptionKey)
  )
}
