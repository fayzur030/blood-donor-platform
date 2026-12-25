import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'

import { NotFoundContent } from './not-found-content'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('Metadata.notFound')

  return {
    title: t('title'),
    description: t('description'),
  }
}

export default function NotFound() {
  return <NotFoundContent />
}
