import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { ArrowLeft } from 'lucide-react'

import { LoginForm } from '@/features/auth/components/login-form'
import { resolveAppLocale } from '@/i18n/locales'
import { getAuthPageMetadata } from '@/i18n/metadata'
import { Link } from '@/i18n/navigation'
import { getSafeRedirectPath } from '@/i18n/redirects'

type LoginPageProps = {
  params: Promise<{ locale: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export async function generateMetadata({
  params,
}: Pick<LoginPageProps, 'params'>): Promise<Metadata> {
  const { locale } = await params
  return getAuthPageMetadata(resolveAppLocale(locale), 'login')
}

export default async function LoginPage({
  searchParams,
}: Pick<LoginPageProps, 'searchParams'>) {
  const query = await searchParams
  const redirectTo = getSafeRedirectPath(query.redirectTo)
  const t = await getTranslations('Navigation')

  return (
    <div className='flex w-full flex-1 items-center justify-center px-4 pb-8 sm:px-8'>
      <div className='w-full max-w-[440px]'>
        <Link
          href='/'
          className='mb-3 inline-flex min-h-10 items-center gap-2 rounded-lg px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
        >
          <ArrowLeft className='size-4' aria-hidden='true' />
          {t('home')}
        </Link>
        <LoginForm redirectTo={redirectTo} />
      </div>
    </div>
  )
}
