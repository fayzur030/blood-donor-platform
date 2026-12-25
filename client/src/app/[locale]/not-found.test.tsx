import { NextIntlClientProvider } from 'next-intl'
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import NotFound from './not-found'
import { createAppTranslator } from '@/i18n/translate'
import type { AppLocale } from '@/i18n/routing'
import bn from '../../../messages/bn.json'
import en from '../../../messages/en.json'

function renderNotFound(locale: AppLocale = 'en') {
  return render(
    <NextIntlClientProvider
      locale={locale}
      messages={locale === 'bn' ? bn : en}
    >
      <NotFound />
    </NextIntlClientProvider>
  )
}

describe('NotFound page', () => {
  it('shows the requested message and localized navigation actions', () => {
    renderNotFound()

    expect(screen.getByRole('heading', { name: 'Oops! Page Not Found' })).toBeInTheDocument()
    expect(screen.getByText("The page you're looking for doesn't exist or may have been moved.")).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Back to Home' })).toHaveAttribute('href', '/en')
    expect(screen.getByRole('link', { name: 'Explore Blood Requests' })).toHaveAttribute(
      'href',
      '/en/donation-requests'
    )
  })

  it('shows the Bengali message and links with the Bengali locale prefix', () => {
    const t = createAppTranslator('bn')
    renderNotFound('bn')

    expect(
      screen.getByRole('heading', { name: t('NotFound.title') })
    ).toBeInTheDocument()
    expect(screen.getByText(t('NotFound.description'))).toBeInTheDocument()
    expect(
      screen.getByText(t('NotFound.eyebrow'))
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: t('NotFound.backHome') })
    ).toHaveAttribute('href', '/bn')
    expect(
      screen.getByRole('link', { name: t('NotFound.exploreRequests') })
    ).toHaveAttribute('href', '/bn/donation-requests')
  })
})
