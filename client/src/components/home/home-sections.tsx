import { useTranslations } from 'next-intl'

import { Link } from '@/i18n/navigation'
import { ArrowRight, Search, UserRoundPlus } from 'lucide-react'

import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const FEATURED_LINKS = [
  {
    key: 'find',
    href: '/search',
    icon: Search,
  },
  {
    key: 'requests',
    href: '/donation-requests',
    icon: ArrowRight,
  },
  {
    key: 'join',
    href: '/register',
    icon: UserRoundPlus,
  },
] as const

type FeaturedKey = (typeof FEATURED_LINKS)[number]['key']

function getFeaturedTextKey(
  key: FeaturedKey,
  part: 'Title' | 'Description' | 'Action'
) {
  return `${key}${part}` as
    | 'findTitle'
    | 'findDescription'
    | 'findAction'
    | 'requestsTitle'
    | 'requestsDescription'
    | 'requestsAction'
    | 'joinTitle'
    | 'joinDescription'
    | 'joinAction'
}

export function HomeSections() {
  const t = useTranslations('Home.featured')

  return (
    <>
      <section
        aria-labelledby='featured-title'
        className='border-t border-border/60 bg-muted/20 py-14 sm:py-18 lg:py-22'
      >
        <div className='mx-auto w-full max-w-350 px-4 sm:px-6 lg:px-8'>
          <div className='home-reveal max-w-2xl'>
            <h2
              id='featured-title'
              className='font-heading text-2xl font-semibold tracking-tight text-foreground sm:text-3xl'
            >
              {t('title')}
            </h2>
            <p className='mt-3 text-base leading-relaxed text-muted-foreground'>
              {t('description')}
            </p>
          </div>

          <div className='home-reveal-stagger mt-8 grid gap-4 md:grid-cols-3'>
            {FEATURED_LINKS.map(({ key, href, icon: Icon }) => (
                <article
                  key={href}
                  className='home-reveal home-hover-lift flex h-full flex-col rounded-xl border border-border/80 bg-card p-5 sm:p-6'
                >
                  <span className='flex size-10 items-center justify-center rounded-lg bg-accent text-primary'>
                    <Icon className='size-5' aria-hidden='true' />
                  </span>
                  <h3 className='mt-5 font-heading text-lg font-semibold text-foreground'>
                    {t(getFeaturedTextKey(key, 'Title'))}
                  </h3>
                  <p className='mt-2 flex-1 text-sm leading-relaxed text-muted-foreground'>
                    {t(getFeaturedTextKey(key, 'Description'))}
                  </p>
                  <Link
                    href={href}
                    className={cn(
                      buttonVariants({ variant: 'ghost', size: 'sm' }),
                      'home-hover-button mt-4 -ml-2 w-fit gap-2 text-primary hover:text-primary'
                    )}
                  >
                    {t(getFeaturedTextKey(key, 'Action'))}
                    <ArrowRight className='size-3.5' aria-hidden='true' />
                  </Link>
                </article>
              )
            )}
          </div>
        </div>
      </section>
    </>
  )
}
