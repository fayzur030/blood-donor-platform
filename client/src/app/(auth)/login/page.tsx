import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'

import { LoginForm } from '@/features/auth/components/login-form'

type LoginPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

function getRedirectTo(value: string | string[] | undefined) {
  if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//')) {
    return '/'
  }

  try {
    const url = new URL(value, 'https://rokto-bondhu.local')
    return url.origin === 'https://rokto-bondhu.local'
      ? `${url.pathname}${url.search}${url.hash}`
      : '/'
  } catch {
    return '/'
  }
}

export const metadata: Metadata = {
  title: 'Login',
  description:
    'Sign in to your account to manage donation requests, connect with donors, and help save lives.',
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const query = await searchParams
  const redirectTo = getRedirectTo(query.redirectTo)

  return (
    <div className='flex min-h-svh w-full items-center justify-center bg-muted/40 px-4 py-8 sm:px-8'>
      <div className='w-full max-w-[440px]'>
        <Link
          href='/'
          className='mb-3 inline-flex min-h-10 items-center gap-2 rounded-lg px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
        >
          <ArrowLeft className='size-4' aria-hidden='true' />
          Home
        </Link>
        <LoginForm redirectTo={redirectTo} />
      </div>
    </div>
  )
}
