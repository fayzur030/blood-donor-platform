import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { Link } from '@/i18n/navigation'
import { ArrowLeft } from 'lucide-react'

import { RegisterForm } from '@/features/auth/components/register-form'
import { resolveAppLocale } from '@/i18n/locales'
import { getAuthPageMetadata } from '@/i18n/metadata'

type RegisterPageProps = {
  params: Promise<{ locale: string }>
}

export async function generateMetadata({
  params,
}: RegisterPageProps): Promise<Metadata> {
  const { locale } = await params
  return getAuthPageMetadata(resolveAppLocale(locale), 'register')
}

export default async function RegisterPage() {
  const t = await getTranslations('Navigation')

  return (
    <div className='flex w-full flex-1 items-center justify-center px-4 pb-8 sm:px-8'>
      <div className='w-full max-w-160'>
        <Link
          href='/'
          className='mb-3 inline-flex min-h-10 items-center gap-2 rounded-lg px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
        >
          <ArrowLeft className='size-4' aria-hidden='true' />
          {t('home')}
        </Link>
        <RegisterForm />
      </div>
    </div>
  )
}
