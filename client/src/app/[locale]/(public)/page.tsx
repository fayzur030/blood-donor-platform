import type { Metadata } from 'next'

import { DonationFactsGrid } from '@/components/home/donation-facts-grid'
import { DonationMarquee } from '@/components/home/donation-marquee'
import { DonorCommitment } from '@/components/home/donor-commitment'
import { HeroBanner } from '@/components/home/hero-banner'
import { HomepageMotion } from '@/components/home/homepage-motion'
import { HowItWorks } from '@/components/home/how-it-works'
import { HomeSections } from '@/components/home/home-sections'
import { PublicDonationRequests } from '@/components/home/public-donation-requests'

import { WhyDonateBlood } from '@/components/home/why-donate-blood'
import { resolveAppLocale } from '@/i18n/locales'
import { getPageMetadata } from '@/i18n/metadata'

interface HomePageProps {
  params: Promise<{ locale: string }>
}

export async function generateMetadata({
  params,
}: Pick<HomePageProps, 'params'>): Promise<Metadata> {
  const { locale } = await params
  return getPageMetadata(resolveAppLocale(locale), 'home')
}

export default function Home() {
  return (
    <HomepageMotion>
      <HeroBanner />
      <DonationMarquee />
      <HomeSections />
      <PublicDonationRequests />
      <DonorCommitment />
      <WhyDonateBlood />
      <DonationFactsGrid />
      <HowItWorks />
    </HomepageMotion>
  )
}
