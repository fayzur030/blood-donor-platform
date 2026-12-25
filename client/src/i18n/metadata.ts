import type {Metadata} from 'next'

import type {AppLocale} from './routing'
import {createAppTranslator} from './translate'

const SITE_NAME = 'RoktoBondhu'

export function getRootMetadata(locale: AppLocale): Metadata {
  const t = createAppTranslator(locale)
  const description = t('Metadata.site.description')
  const socialDescription = t('Metadata.site.socialDescription')

  return {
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

export function getAuthPageMetadata(
  locale: AppLocale,
  page: 'login' | 'register'
): Metadata {
  const t = createAppTranslator(locale)
  const title =
    page === 'login'
      ? t('Metadata.login.title')
      : t('Metadata.register.title')
  const description =
    page === 'login'
      ? t('Metadata.login.description')
      : t('Metadata.register.description')

  return { title, description }
}
