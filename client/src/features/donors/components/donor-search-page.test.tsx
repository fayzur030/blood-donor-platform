import { NextIntlClientProvider } from 'next-intl'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { DonorSearchPage } from './donor-search-page'
import { getLocationDisplayName } from '@/features/auth/data/bangladesh-locations-bn'
import { getBloodGroupAccessibleLabel } from '@/lib/blood-groups'
import { formatNumber } from '@/i18n/format'
import { createAppTranslator } from '@/i18n/translate'
import type { AppLocale } from '@/i18n/routing'
import bn from '../../../../messages/bn.json'
import en from '../../../../messages/en.json'

const mocks = vi.hoisted(() => ({
  routerReplace: vi.fn(),
  routerPush: vi.fn(),
  searchDonors: vi.fn(),
  query: new URLSearchParams('bloodGroup=A%2B&district=Dhaka&upazila=Savar'),
}))

vi.mock('next/navigation', () => ({
  useSearchParams: () => mocks.query,
}))

vi.mock('@/i18n/navigation', () => {
  const router = {
    replace: mocks.routerReplace,
    push: mocks.routerPush,
  }
  return {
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
    usePathname: () => '/search',
    useRouter: () => router,
  }
})

vi.mock('@/features/donors/services/donors', () => ({
  DonorSearchApiError: class DonorSearchApiError extends Error {},
  searchDonors: mocks.searchDonors,
}))

beforeEach(() => {
  mockReset()
  vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({ matches: false }))
})

function mockReset() {
  mocks.routerReplace.mockReset()
  mocks.routerPush.mockReset()
  mocks.searchDonors.mockReset()
  mocks.query = new URLSearchParams(
    'bloodGroup=A%2B&district=Dhaka&upazila=Savar'
  )
}

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe.each(['en', 'bn'] as const)('DonorSearchPage (%s)', (locale) => {
  it('searches with canonical values and displays localized location labels', async () => {
    const t = createAppTranslator(locale)
    mocks.searchDonors.mockResolvedValue([
      {
        id: '507f1f77bcf86cd799439030',
        name: 'Rahim Uddin',
        avatar: null,
        bloodGroup: 'A+',
        district: 'Dhaka',
        upazila: 'Savar',
      },
    ])

    render(
      <NextIntlClientProvider
        locale={locale}
        messages={locale === 'bn' ? bn : en}
      >
        <DonorSearchPage />
      </NextIntlClientProvider>
    )

    expect(
      screen.getByRole('heading', { name: t('DonorSearch.title') })
    ).toBeInTheDocument()

    await waitFor(() => {
      expect(mocks.searchDonors).toHaveBeenCalledWith(
        { bloodGroup: 'A+', district: 'Dhaka', upazila: 'Savar' },
        expect.any(AbortSignal)
      )
    })

    expect(await screen.findByText('Rahim Uddin')).toBeInTheDocument()
    expect(
      screen.getByText(
        getLocationDisplayName('Savar', 'Dhaka', locale as AppLocale)
      )
    ).toBeInTheDocument()
    expect(
      screen.getByText(getBloodGroupAccessibleLabel('A+', locale as AppLocale))
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        t('DonorSearch.resultCountOne', {
          count: formatNumber(1, locale as AppLocale),
        })
      )
    ).toBeInTheDocument()

    const detailsLink = screen.getByRole('link', {
      name: new RegExp(t('DonorSearch.viewDetails')),
    })
    const href = detailsLink.getAttribute('href') ?? ''
    const detailsUrl = new URL(href, 'https://rokto-bondhu.local')
    expect(detailsUrl.pathname).toBe('/donors/507f1f77bcf86cd799439030')
    expect(detailsUrl.searchParams.get('name')).toBeNull()
    expect(detailsUrl.searchParams.get('avatar')).toBeNull()
    expect(detailsUrl.searchParams.get('bloodGroup')).toBeNull()
    expect(detailsUrl.searchParams.get('district')).toBeNull()
    expect(detailsUrl.searchParams.get('upazila')).toBeNull()
    expect(detailsUrl.searchParams.get('returnTo')).toBe(
      '/search?bloodGroup=A%2B&district=Dhaka&upazila=Savar'
    )
    expect(mocks.routerReplace).not.toHaveBeenCalled()
    expect(mocks.routerPush).not.toHaveBeenCalled()
  })

  it('shows localized filter validation before searching', async () => {
    const user = userEvent.setup()
    const t = createAppTranslator(locale)
    mocks.query = new URLSearchParams()

    render(
      <NextIntlClientProvider
        locale={locale}
        messages={locale === 'bn' ? bn : en}
      >
        <DonorSearchPage />
      </NextIntlClientProvider>
    )

    expect(
      await screen.findByText(t('DonorSearch.chooseFilterTitle'))
    ).toBeInTheDocument()

    await user.click(
      screen.getByRole('button', { name: t('DonorSearch.search') })
    )

    expect(
      await screen.findByText(t('DonorSearch.chooseFilterError'))
    ).toBeInTheDocument()
    expect(mocks.searchDonors).not.toHaveBeenCalled()
  })
})
