import type { Metadata } from 'next'
import { Suspense } from 'react'

import { DonorSearchPage } from '@/features/donors/components/donor-search-page'
import { Skeleton } from '@/components/ui/skeleton'
import { resolveAppLocale } from '@/i18n/locales'
import { getPageMetadata } from '@/i18n/metadata'

interface SearchPageProps {
  params: Promise<{ locale: string }>
}

export async function generateMetadata({
  params,
}: Pick<SearchPageProps, 'params'>): Promise<Metadata> {
  const { locale } = await params
  return getPageMetadata(resolveAppLocale(locale), 'search')
}

export default function SearchPage() {
  return (
    <Suspense fallback={<SearchPageFallback />}>
      <DonorSearchPage />
    </Suspense>
  )
}

function SearchPageFallback() {
  return (
    <div className='mx-auto w-full max-w-6xl space-y-8'>
      <Skeleton className='h-10 w-64' />
      <Skeleton className='h-56 w-full rounded-xl' />
    </div>
  )
}
