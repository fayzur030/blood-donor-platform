import { useTranslations } from 'next-intl'
import { Droplet, Heart, type LucideIcon } from 'lucide-react'

import { cn } from '@/lib/utils'

type AwarenessPhrase = {
  key: 'phraseOne' | 'phraseTwo' | 'phraseThree' | 'phraseFour' | 'phraseFive'
  icon: LucideIcon
}

const PHRASES: readonly AwarenessPhrase[] = [
  { key: 'phraseOne', icon: Heart },
  { key: 'phraseTwo', icon: Droplet },
  { key: 'phraseThree', icon: Heart },
  { key: 'phraseFour', icon: Droplet },
  { key: 'phraseFive', icon: Heart },
]

export function DonationMarquee() {
  const t = useTranslations('Home.marquee')

  return (
    <section
      aria-labelledby='donation-marquee-title'
      className='home-reveal bg-background'
    >
      <div className='mx-auto w-full max-w-350 px-4 sm:px-6 lg:px-8'>
        <h2 id='donation-marquee-title' className='sr-only'>
          {t('title')}
        </h2>

        <div className='group relative overflow-hidden border-y border-border/60 py-5 sm:py-6'>
          {/* Edge fades use the page background token so phrases enter and exit softly */}
          <div
            aria-hidden='true'
            className='pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-linear-to-r from-background to-transparent motion-reduce:hidden sm:w-28 lg:w-32'
          />
          <div
            aria-hidden='true'
            className='pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-linear-to-l from-background to-transparent motion-reduce:hidden sm:w-28 lg:w-32'
          />

          <div className='flex w-max animate-marquee group-hover:[animation-play-state:paused] motion-reduce:w-full motion-reduce:animate-none'>
            <MarqueeItems />
            <MarqueeItems duplicate />
          </div>
        </div>
      </div>
    </section>
  )
}

function MarqueeItems({ duplicate = false }: { duplicate?: boolean }) {
  const t = useTranslations('Home.marquee')

  return (
    <ul
      aria-hidden={duplicate || undefined}
      className={cn(
        'flex shrink-0 items-center gap-8 pr-8',
        duplicate
          ? 'motion-reduce:hidden'
          : 'motion-reduce:w-full motion-reduce:flex-wrap motion-reduce:gap-y-3 motion-reduce:pr-0'
      )}
    >
      {PHRASES.map(({ key, icon: Icon }) => (
        <li key={key} className='flex shrink-0 items-center gap-8'>
          <span className='whitespace-nowrap text-body-sm font-medium text-muted-foreground'>
            {t(key)}
          </span>
          <Icon className='size-4 shrink-0 text-primary' aria-hidden='true' />
        </li>
      ))}
    </ul>
  )
}
