import { HeroBanner } from "@/components/home/hero-banner";
import { HomeSections } from "@/components/home/home-sections";
import { HowItWorks } from "@/components/home/how-it-works";
import { WhyDonateBlood } from "@/components/home/why-donate-blood";

export default function Home() {
  return (
    <>
      <HeroBanner />
      <WhyDonateBlood />
      <HowItWorks />
      <HomeSections />
    </>
  );
}
