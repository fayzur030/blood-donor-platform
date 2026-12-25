import { NextIntlClientProvider } from 'next-intl'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { LoginForm } from '@/features/auth/components/login-form'
import { RegisterForm } from '@/features/auth/components/register-form'
import bn from '../../../../messages/bn.json'
import en from '../../../../messages/en.json'
import { createAppTranslator } from '@/i18n/translate'
import type { AppLocale } from '@/i18n/routing'

vi.mock('@/i18n/navigation', () => {
  const router = {
    replace: vi.fn(),
    push: vi.fn(),
    refresh: vi.fn(),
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
    useRouter: () => router,
  }
})

vi.mock('@/lib/auth-client', () => ({
  authClient: {
    useSession: () => ({
      refetch: vi.fn(),
      data: null,
      isPending: false,
    }),
    signIn: { email: vi.fn() },
    getSession: vi.fn(),
  },
}))

vi.mock('@/features/auth/services/registration', () => ({
  registerAccount: vi.fn(),
  uploadRegistrationAvatar: vi.fn(),
}))

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}))

function renderWithLocale(
  locale: AppLocale,
  children: ReactNode
) {
  return render(
    <NextIntlClientProvider
      locale={locale}
      messages={locale === 'bn' ? bn : en}
    >
      {children}
    </NextIntlClientProvider>
  )
}

beforeEach(() => {
  vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({ matches: false }))
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe.each(['en', 'bn'] as const)('Auth forms (%s)', (locale) => {
  const t = createAppTranslator(locale)

  it('renders the login form with localized labels and validation', async () => {
    const user = userEvent.setup()
    renderWithLocale(locale, <LoginForm />)

    expect(
      screen.getByRole('heading', { name: t('Auth.login.title') })
    ).toBeInTheDocument()
    expect(screen.getByText(t('Auth.login.subtitle'))).toBeInTheDocument()
    expect(screen.getByLabelText(t('Forms.labels.email'))).toBeInTheDocument()
    expect(
      screen.getByLabelText(t('Forms.labels.password'))
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: t('Auth.login.submit') })
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: t('Auth.login.registerLink') })
    ).toHaveAttribute('href', '/register')

    await user.click(screen.getByRole('button', { name: t('Auth.login.submit') }))

    await waitFor(() => {
      expect(screen.getAllByText(t('Auth.validation.emailRequired')).length).toBeGreaterThan(0)
      expect(screen.getAllByText(t('Auth.validation.passwordRequired')).length).toBeGreaterThan(0)
    })
  })

  it('renders the register form with localized labels, placeholders, and validation', async () => {
    const user = userEvent.setup()
    renderWithLocale(locale, <RegisterForm />)

    expect(
      screen.getByRole('heading', { name: t('Auth.register.title') })
    ).toBeInTheDocument()
    expect(
      screen.getByLabelText(new RegExp('^' + t('Forms.labels.fullName')))
    ).toBeInTheDocument()
    expect(
      screen.getByLabelText(new RegExp('^' + t('Forms.labels.bloodGroup')))
    ).toBeInTheDocument()
    expect(
      screen.getByLabelText(new RegExp('^' + t('Forms.labels.district')))
    ).toBeInTheDocument()
    expect(
      screen.getByLabelText(new RegExp('^' + t('Forms.labels.upazila')))
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: t('Auth.register.submit') })
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: t('Auth.register.loginLink') })
    ).toHaveAttribute('href', '/login')

    await user.click(
      screen.getByRole('button', { name: t('Auth.register.submit') })
    )

    await waitFor(() => {
      expect(screen.getAllByText(t('Auth.validation.fullNameRequired')).length).toBeGreaterThan(0)
      expect(screen.getAllByText(t('Auth.validation.avatarRequired')).length).toBeGreaterThan(0)
    })
  })
})
