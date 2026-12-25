import { NextIntlClientProvider } from 'next-intl'
import { render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { Footer } from './footer'
import { createAppTranslator } from '@/i18n/translate'
import type { AppLocale } from '@/i18n/routing'
import bn from '../../../messages/bn.json'
import en from '../../../messages/en.json'

function renderFooter(locale: AppLocale = 'en') {
  return render(
    <NextIntlClientProvider
      locale={locale}
      messages={locale === 'bn' ? bn : en}
    >
      <Footer />
    </NextIntlClientProvider>
  )
}

beforeEach(() => {
  vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({ matches: false }))
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('Footer', () => {
  it('keeps the main navigation, contact, and donor actions available', () => {
    renderFooter()

    expect(screen.getByRole('navigation', { name: 'Quick Links' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Find a Donor' })).toHaveAttribute('href', '/en/search')
    expect(screen.getByRole('link', { name: 'Blood Requests' })).toHaveAttribute(
      'href',
      '/en/donation-requests'
    )
    expect(screen.getByRole('link', { name: 'support@bloodbridge.org' })).toHaveAttribute(
      'href',
      'mailto:support@bloodbridge.org'
    )
    expect(screen.getByRole('link', { name: '+880 1712-345678' })).toHaveAttribute(
      'href',
      'tel:+8801712345678'
    )
    expect(
      screen.getAllByRole('link', { name: 'Become a Donor' }).every((link) => link.getAttribute('href') === '/en/register')
    ).toBe(true)
  })

  it('renders localized Bengali links and copy with the Bengali locale prefix', () => {
    const t = createAppTranslator('bn')
    renderFooter('bn')

    expect(
      screen.getByRole('navigation', { name: t('Footer.quickLinks') })
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: t('Navigation.findDonor') })
    ).toHaveAttribute('href', '/bn/search')
    expect(
      screen.getByRole('link', { name: t('Navigation.bloodRequests') })
    ).toHaveAttribute('href', '/bn/donation-requests')
    expect(screen.getByText(t('Footer.description'))).toBeInTheDocument()
    expect(screen.getByText(t('Footer.copyright'))).toBeInTheDocument()
    expect(
      screen.getAllByRole('link', { name: t('Footer.ctaButton') }).length
    ).toBeGreaterThan(0)
  })
})
