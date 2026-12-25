import Image from 'next/image'
import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { CircleArrowRight } from 'lucide-react'

import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

type GridCell =
  | {
      kind: 'card'
      id: string
      titleKey: 'whyTitle' | 'whoTitle' | 'mythsTitle'
      pointKeys: readonly (
        | 'whyPointOne'
        | 'whyPointTwo'
        | 'whyPointThree'
        | 'whoPointOne'
        | 'whoPointTwo'
        | 'whoPointThree'
        | 'whoPointFour'
        | 'mythsPointOne'
        | 'mythsPointTwo'
        | 'mythsPointThree'
      )[]
      href: string
      tone: 'primary' | 'secondary'
    }
  | {
      kind: 'photo'
      id: string
      src: string
      altKey: 'bloodDrawAlt' | 'heartInHandsAlt' | 'bloodBagsAlt'
    }

/**
 * Six cells in visual order: three text cards that alternate with three photos,
 * so the 3x2 desktop grid reads as a checkerboard.
 *
 * Swap the photos by replacing the files in `/public/images/`.
 * Update the `href` values to change where each "Read More…" button goes.
 */
const GRID_CELLS: readonly GridCell[] = [
  {
    kind: 'card',
    id: 'why-donate-blood',
    titleKey: 'whyTitle',
    pointKeys: ['whyPointOne', 'whyPointTwo', 'whyPointThree'],
    href: '/donation-requests',
    tone: 'primary',
  },
  {
    kind: 'photo',
    id: 'blood-draw',
    src: '/images/blood-draw-closeup.png',
    altKey: 'bloodDrawAlt',
  },
  {
    kind: 'card',
    id: 'who-can-donate',
    titleKey: 'whoTitle',
    pointKeys: [
      'whoPointOne',
      'whoPointTwo',
      'whoPointThree',
      'whoPointFour',
    ],
    href: '/register',
    tone: 'primary',
  },
  {
    kind: 'photo',
    id: 'heart-in-hands',
    src: '/images/heart-in-hands.png',
    altKey: 'heartInHandsAlt',
  },
  {
    kind: 'card',
    id: 'common-misconceptions',
    titleKey: 'mythsTitle',
    pointKeys: ['mythsPointOne', 'mythsPointTwo', 'mythsPointThree'],
    href: '/search',
    tone: 'primary',
  },
  {
    kind: 'photo',
    id: 'blood-bags',
    src: '/images/blood-bags.png',
    altKey: 'bloodBagsAlt',
  },
]

export function DonationFactsGrid() {
  const t = useTranslations('Home.facts')

  return (
    <section
      aria-labelledby='donation-facts-title'
      className='border-t border-border/60 bg-background py-14 sm:py-18 lg:py-22'
    >
      <div className='mx-auto w-full max-w-350 px-4 sm:px-6 lg:px-8'>
        <h2 id='donation-facts-title' className='sr-only'>
          {t('titleSr')}
        </h2>

        <div className='home-reveal-stagger grid grid-cols-1 items-stretch gap-0 overflow-hidden rounded-xl border border-border/60 md:grid-cols-2 lg:grid-cols-3'>
          {GRID_CELLS.map((cell) =>
            cell.kind === 'card' ? (
              <FactCard
                key={cell.id}
                cell={cell}
                title={t(cell.titleKey)}
                points={cell.pointKeys.map((key) => t(key))}
                actionLabel={t('readMore')}
              />
            ) : (
              <PhotoCell key={cell.id} cell={cell} alt={t(cell.altKey)} />
            )
          )}
        </div>
      </div>
    </section>
  )
}

function FactCard({
  cell,
  title,
  points,
  actionLabel,
}: {
  cell: Extract<GridCell, { kind: 'card' }>
  title: string
  points: readonly string[]
  actionLabel: string
}) {
  return (
    <article
      id={cell.id}
      className='home-reveal flex h-full scroll-mt-32 flex-col justify-between gap-8 bg-background p-6 transition-colors duration-200 hover:bg-muted/20 sm:p-10 lg:p-12'
    >
      <div>
        <h3 className='home-reveal font-heading text-h3 font-semibold text-balance text-foreground'>
          {title}
        </h3>

        <ul className='home-reveal-stagger mt-6 flex flex-col gap-3.5'>
          {points.map((point) => (
            <li
              key={point}
              className='home-reveal flex gap-3 text-body text-pretty text-muted-foreground'
            >
              <span
                aria-hidden='true'
                className='mt-2.5 size-1.5 shrink-0 rounded-full bg-primary'
              />
              <span>{point}</span>
            </li>
          ))}
        </ul>
      </div>

      <Link
        href={cell.href}
        className={cn(
          buttonVariants({
            variant: cell.tone === 'primary' ? 'default' : 'secondary',
            size: 'lg',
          }),
          'home-reveal home-hover-button h-11 w-fit gap-2.5 rounded-md px-5 text-label font-semibold text-primary-foreground shadow-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2'
        )}
      >
        {actionLabel}
        <CircleArrowRight className='size-4.5' aria-hidden='true' />
      </Link>
    </article>
  )
}

function PhotoCell({
  cell,
  alt,
}: {
  cell: Extract<GridCell, { kind: 'photo' }>
  alt: string
}) {
  return (
    <div className='home-reveal group relative min-h-[280px] overflow-hidden bg-muted'>
      <Image
        src={cell.src}
        alt={alt}
        fill
        sizes='(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw'
        className='object-cover object-center transition-transform duration-700 group-hover:scale-105 motion-reduce:transform-none motion-reduce:transition-none'
      />
    </div>
  )
}
