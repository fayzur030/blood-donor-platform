import { NextIntlClientProvider } from 'next-intl'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import bn from '../../../messages/bn.json'
import en from '../../../messages/en.json'
import { LanguageSwitcher } from './language-switcher'

const { mockReplace, mockPathname } = vi.hoisted(() => ({
  mockReplace: vi.fn(),
  mockPathname: { current: '/en/search' },
}))

vi.mock('next/navigation', () => ({
  redirect: vi.fn(),
  permanentRedirect: vi.fn(),
  usePathname: () => mockPathname.current,
  useRouter: () => ({
    replace: mockReplace,
    push: vi.fn(),
    prefetch: vi.fn(),
    refresh: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
  }),
}))

function renderSwitcher({
  locale = 'en',
  compact = false,
  onLocaleChange,
}: {
  locale?: 'en' | 'bn'
  compact?: boolean
  onLocaleChange?: () => void
} = {}) {
  return render(
    <NextIntlClientProvider
      locale={locale}
      messages={locale === 'en' ? en : bn}
    >
      <LanguageSwitcher compact={compact} onLocaleChange={onLocaleChange} />
    </NextIntlClientProvider>
  )
}

beforeEach(() => {
  mockReplace.mockReset()
  mockPathname.current = '/en/search'
  window.history.replaceState({}, '', '/en/search?q=blood&page=2#results')
  document.cookie = 'NEXT_LOCALE=; Max-Age=0; path=/'
})

afterEach(() => {
  cleanup()
  window.history.replaceState({}, '', '/')
})

describe('LanguageSwitcher', () => {
  it('shows the current language with an accessible action name', () => {
    renderSwitcher()

    expect(
      screen.getByRole('button', {
        name: 'Change language. Current language: English (EN)',
      })
    ).toHaveTextContent('English')
    expect(screen.getByText('EN')).toBeInTheDocument()
  })

  it('switches from English to Bengali, preserving the page and query parameters', async () => {
    const onLocaleChange = vi.fn()
    const user = userEvent.setup()
    renderSwitcher({ onLocaleChange })

    await user.click(
      screen.getByRole('button', {
        name: 'Change language. Current language: English (EN)',
      })
    )
    await user.click(await screen.findByRole('menuitemradio', { name: /বাংলা/ }))

    expect(mockReplace).toHaveBeenCalledTimes(1)
    expect(mockReplace).toHaveBeenCalledWith(
      '/bn/search?q=blood&page=2#results'
    )
    expect(document.cookie).toContain('NEXT_LOCALE=bn')
    expect(onLocaleChange).toHaveBeenCalledTimes(1)
  })

  it('switches back from Bengali to English and updates the locale cookie', async () => {
    mockPathname.current = '/bn/dashboard'
    window.history.replaceState({}, '', '/bn/dashboard?tab=profile')
    const user = userEvent.setup()
    renderSwitcher({ locale: 'bn' })

    await user.click(
      screen.getByRole('button', {
        name: 'ভাষা পরিবর্তন করুন। বর্তমান ভাষা: বাংলা (BN)',
      })
    )
    await user.click(await screen.findByRole('menuitemradio', { name: /English/ }))

    expect(mockReplace).toHaveBeenCalledWith('/en/dashboard?tab=profile')
    expect(document.cookie).toContain('NEXT_LOCALE=en')
  })

  it('supports a compact trigger while keeping the full accessible name', () => {
    renderSwitcher({ compact: true })

    const trigger = screen.getByRole('button', {
      name: 'Change language. Current language: English (EN)',
    })
    expect(trigger).toHaveTextContent('EN')
    expect(trigger).not.toHaveTextContent('English')
  })

  it('does not navigate when the current language is selected again', async () => {
    const onLocaleChange = vi.fn()
    const user = userEvent.setup()
    renderSwitcher({ onLocaleChange })

    await user.click(
      screen.getByRole('button', {
        name: 'Change language. Current language: English (EN)',
      })
    )
    await user.click(await screen.findByRole('menuitemradio', { name: /English/ }))

    expect(mockReplace).not.toHaveBeenCalled()
    expect(onLocaleChange).toHaveBeenCalledTimes(1)
  })
})
