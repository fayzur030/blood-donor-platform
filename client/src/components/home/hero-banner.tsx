import Image from 'next/image'
import Link from 'next/link'
import { Search, UserRoundPlus } from 'lucide-react'

import { buttonVariants } from '@/components/ui/button'
import { geistSans } from '@/lib/fonts'
import { cn } from '@/lib/utils'

export function HeroBanner() {
  return (
    <section
      aria-labelledby='hero-heading'
      className={cn(geistSans.className, 'relative overflow-hidden bg-background')}
    >
      {/* Right Background Gradient */}
      <div className='pointer-events-none absolute inset-y-0 right-0 hidden w-[48%] bg-linear-to-l from-primary/10 via-primary/5 to-transparent lg:block' />

      <div className='relative mx-auto grid max-w-350 items-center gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-[0.92fr_1.08fr] lg:gap-14 lg:px-8 lg:py-20'>
        {/* Hero Content */}
        <div className='home-reveal max-w-xl text-left'>
          <p className='mb-5 inline-flex items-center gap-2 text-sm font-semibold text-primary sm:text-base'>
            <span aria-hidden='true' className='h-px w-8 bg-primary' />
            Give blood. Be there when it matters.
          </p>

          <h1
            id='hero-heading'
            className='text-[clamp(2.8rem,5.4vw,5rem)] leading-[1.02] font-extrabold tracking-[-0.035em] text-foreground'
          >
            Donate Blood,
            <br className='hidden sm:block' /> Save Lives.
          </h1>

          <p className='mt-6 max-w-[52ch] text-lg leading-relaxed font-normal text-muted-foreground sm:text-lg'>
            A single donation can make a world of difference. Join our blood
            donation community and help those in need. Together, we can build a
            healthier, kindler and more compassionate society.
          </p>

          {/* Hero Buttons */}
          <div className='mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:gap-4'>
            <Link
              href='/search'
              className={cn(
                buttonVariants({ size: 'lg' }),
                'home-hover-button h-12 justify-center gap-2 rounded-lg px-6 text-base font-semibold shadow-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2'
              )}
            >
              <Search className='size-4.5' aria-hidden='true' />
              Find Blood Donors
            </Link>

            <Link
              href='/register'
              className={cn(
                buttonVariants({ variant: 'outline', size: 'lg' }),
                'home-hover-button h-12 justify-center gap-2 rounded-lg border-primary/40 bg-background px-6 text-base font-semibold text-primary shadow-none hover:bg-accent hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2'
              )}
            >
              <UserRoundPlus className='size-4.5' aria-hidden='true' />
              Become a Donor
            </Link>
          </div>
        </div>

        {/* Hero Image */}
        <div className='home-reveal home-hero-visual relative mx-auto w-full max-w-155 lg:ml-auto' data-home-delay='1'>
          {/* Soft Image Glow */}
          <div className='home-hero-glow absolute -inset-3 -z-10 rounded-[2rem] bg-primary/10 blur-xl sm:-inset-5' />

          <div className='relative aspect-5/4 overflow-hidden rounded-[1.5rem] border border-border/70 bg-muted shadow-sm sm:aspect-[1.12/1] sm:rounded-[2rem]'>
            <Image
              src='/images/blood-donation-photo.jpg'
              alt='A donor gives blood as collection tubing carries blood into a donation bag.'
              fill
              priority
              sizes='(max-width: 640px) 100vw, (max-width: 1024px) 90vw, 52vw'
              className='home-hero-image object-cover object-[72%_center]'
            />
          </div>
        </div>
      </div>
    </section>
  )
}
