import { redirect } from '@/i18n/navigation'
import { resolveAppLocale } from '@/i18n/locales'

interface LegacyAllBloodDonationRequestsPageProps {
  params: Promise<{ locale: string }>
}

export default async function LegacyAllBloodDonationRequestsPage({
  params,
}: LegacyAllBloodDonationRequestsPageProps) {
  const { locale } = await params

  redirect({
    href: '/dashboard/all-blood-donation-request',
    locale: resolveAppLocale(locale),
  })
}
