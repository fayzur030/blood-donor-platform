import { NextIntlClientProvider } from 'next-intl'
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import Home from './page'
import { createAppTranslator } from '@/i18n/translate'
import type { AppLocale } from '@/i18n/routing'
import bn from '../../../../messages/bn.json'
import en from '../../../../messages/en.json'

const mocks = vi.hoisted(() => ({
  getPendingDonationRequests: vi.fn(),
}))

vi.mock('next/image', () => ({
  default: function MockImage({ alt }: { alt: string }) {
    return <span role='img' aria-label={alt} />
  },
}))

vi.mock('next/font/google', () => ({
  Geist: () => ({ variable: '--font-geist-sans', className: 'font-sans' }),
  Geist_Mono: () => ({
    variable: '--font-geist-mono',
    className: 'font-mono',
  }),
}))

vi.mock('@/i18n/navigation', () => ({
  Link: ({
    href,
    children,
    ...props
  }: {
    href: string
    children: ReactNode
  }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}))

vi.mock('@/features/donations/services/donations', () => ({
  DonationRequestApiError: class DonationRequestApiError extends Error {},
  getPendingDonationRequests: mocks.getPendingDonationRequests,
}))

function renderWithLocale(locale: AppLocale) {
  return render(
    <NextIntlClientProvider
      locale={locale}
      messages={locale === 'bn' ? bn : en}
    >
      <Home />
    </NextIntlClientProvider>
  )
}

beforeEach(() => {
  mocks.getPendingDonationRequests.mockReset()
  mocks.getPendingDonationRequests.mockResolvedValue({
    requests: [],
    pagination: { page: 1, limit: 3, total: 0, totalPages: 1 },
  })
  vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({ matches: false }))
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe.each(['en', 'bn'] as const)('Homepage (%s)', (locale) => {
  it('renders all homepage sections with localized content', async () => {
    const user = userEvent.setup()
    const t = createAppTranslator(locale)
    renderWithLocale(locale)

    const heading = screen.getByRole('heading', { level: 1 })
    const heroSection = heading.closest('section')
    expect(heroSection).not.toBeNull()
    const hero = within(heroSection as HTMLElement)
    expect(heading).toHaveTextContent(t('Home.hero.titleLine1'))
    expect(heading).toHaveTextContent(t('Home.hero.titleLine2'))
    expect(hero.getByText(t('Home.hero.description'))).toBeInTheDocument()
    expect(
      hero.getByRole('link', { name: t('Home.hero.findDonors') })
    ).toHaveAttribute('href', '/search')
    expect(
      hero.getByRole('link', { name: t('Home.hero.becomeDonor') })
    ).toHaveAttribute('href', '/register')

    expect(
      screen.getByRole('heading', { name: t('Home.marquee.title') })
    ).toBeInTheDocument()
    expect(
      screen.getAllByText(t('Home.marquee.phraseOne')).length
    ).toBeGreaterThan(0)

    expect(
      screen.getByRole('heading', { name: t('Home.featured.title') })
    ).toBeInTheDocument()
    expect(screen.getByText(t('Home.featured.findDescription'))).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: t('Home.featured.requestsAction') })
    ).toHaveAttribute('href', '/donation-requests')

    expect(
      screen.getByRole('heading', { name: t('Home.publicRequests.title') })
    ).toBeInTheDocument()
    expect(await screen.findByText(t('Home.publicRequests.empty'))).toBeInTheDocument()

    expect(
      screen.getByRole('heading', { name: t('Home.commitment.title') })
    ).toBeInTheDocument()
    expect(screen.getByText(t('Home.commitment.superDonorTitle'))).toBeInTheDocument()
    expect(screen.getByText(t('Home.commitment.braveDonorBody'))).toBeInTheDocument()
    expect(screen.getByText(t('Home.commitment.headlineLine1'))).toBeInTheDocument()
    expect(screen.getByText(t('Home.commitment.paragraphTwo'))).toBeInTheDocument()

    expect(screen.getAllByText(t('Home.why.title')).length).toBeGreaterThan(0)
    expect(screen.getByText(t('Home.why.saveLivesBody'))).toBeInTheDocument()
    expect(screen.getByText(t('Home.why.communityTitle'))).toBeInTheDocument()

    expect(
      screen.getByRole('heading', { name: t('Home.facts.titleSr') })
    ).toBeInTheDocument()
    expect(screen.getByText(t('Home.facts.whyPointOne'))).toBeInTheDocument()
    expect(screen.getAllByText(t('Home.facts.readMore'))).toHaveLength(3)
    expect(
      screen.getByRole('img', { name: t('Home.facts.bloodBagsAlt') })
    ).toBeInTheDocument()

    expect(
      screen.getByRole('heading', { name: t('Home.how.title') })
    ).toBeInTheDocument()
    expect(screen.getAllByText(t('Home.how.createTitle')).length).toBeGreaterThan(0)
    expect(
      screen.getByText(t('Home.how.createDescription'))
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        t('Home.how.stepIndicator', { current: 1, total: 4 })
      )
    ).toBeInTheDocument()

    await user.click(
      screen.getByRole('button', { name: t('Home.how.findTitle') })
    )
    await waitFor(() => {
      expect(screen.getByText(t('Home.how.findDescription'))).toBeInTheDocument()
    })
  }, 20000)
})
