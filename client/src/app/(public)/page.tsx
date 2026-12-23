import { DonationFactsGrid } from '@/components/home/donation-facts-grid'
import { DonationMarquee } from '@/components/home/donation-marquee'
import { DonorCommitment } from '@/components/home/donor-commitment'
import { HeroBanner } from '@/components/home/hero-banner'
import { HomepageMotion } from '@/components/home/homepage-motion'
import { HowItWorks } from '@/components/home/how-it-works'
import { HomeSections } from '@/components/home/home-sections'
import { PublicDonationRequests } from '@/components/home/public-donation-requests'

import { WhyDonateBlood } from '@/components/home/why-donate-blood'

export default function Home() {
  return (
    <HomepageMotion>
      <HeroBanner />
      <DonationMarquee />
      <HomeSections />
      <HowItWorks />
      <PublicDonationRequests />
      <DonorCommitment />
      <WhyDonateBlood />
      <DonationFactsGrid />
    </HomepageMotion>
  )
}
