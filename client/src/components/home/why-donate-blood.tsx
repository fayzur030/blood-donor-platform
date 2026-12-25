import { useTranslations } from 'next-intl'
import { Activity, Droplet, Heart, UsersRound } from 'lucide-react'

const DONATION_REASONS = [
  {
    key: 'saveLives',
    icon: Heart,
  },
  {
    key: 'alwaysNeeded',
    icon: Droplet,
  },
  {
    key: 'community',
    icon: UsersRound,
  },
  {
    key: 'health',
    icon: Activity,
  },
] as const

type ReasonKey = (typeof DONATION_REASONS)[number]['key']

function getReasonTextKey(
  key: ReasonKey,
  part: 'Title' | 'Body'
): `${ReasonKey}${'Title' | 'Body'}` {
  return `${key}${part}`
}

export function WhyDonateBlood() {
  const t = useTranslations('Home.why')

  return (
    <section
      aria-labelledby='why-donate-blood-title'
      className='border-t border-border/60 bg-muted/20 py-14 sm:py-18 lg:py-22'
    >
      <div className='mx-auto w-full max-w-350 px-4 sm:px-6 lg:px-8'>
        <div className='home-reveal text-center'>
          <h2
            id='why-donate-blood-title'
            className='font-heading text-2xl font-semibold tracking-tight text-foreground sm:text-3xl'
          >
            {t('title')}
          </h2>
          <p className='mt-2 text-sm leading-relaxed text-muted-foreground sm:text-base'>
            {t('subtitle')}
          </p>
        </div>

        <div className='home-reveal-stagger mt-10 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-x-10'>
          {DONATION_REASONS.map(({ key, icon: Icon }) => (
            <article key={key} className='home-reveal home-hover-lift rounded-xl p-4 text-left'>
              <span className='flex size-10 items-center justify-center rounded-lg bg-accent text-primary'>
                <Icon className='size-5' aria-hidden='true' />
              </span>
              <h3 className='mt-4 font-heading text-base font-semibold text-foreground'>
                {t(getReasonTextKey(key, 'Title'))}
              </h3>
              <p className='mt-2 text-sm leading-relaxed text-muted-foreground'>
                {t(getReasonTextKey(key, 'Body'))}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
