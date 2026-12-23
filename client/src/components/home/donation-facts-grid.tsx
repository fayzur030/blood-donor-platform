import Image from 'next/image'
import Link from 'next/link'
import { CircleArrowRight } from 'lucide-react'

import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

type GridCell =
  | {
      kind: 'card'
      id: string
      title: string
      points: readonly string[]
      actionLabel: string
      href: string
      tone: 'primary' | 'secondary'
    }
  | {
      kind: 'photo'
      id: string
      src: string
      alt: string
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
    title: 'Why Donate Blood?',
    points: [
      'First and foremost, your donated blood can save a human life—there is no greater reason to donate.',
      'One day, in your own moment of need or emergency, someone else may step forward for you.',
      'Regular blood donation significantly lowers the risk of heart disease and heart attacks.',
    ],
    actionLabel: 'Read More',
    href: '/donation-requests',
    tone: 'primary',
  },
  {
    kind: 'photo',
    id: 'blood-draw',
    src: '/images/blood-draw-closeup.png',
    alt: 'A healthcare professional in white gloves steadying a donor’s arm while a needle draws blood into tubing.',
  },
  {
    kind: 'card',
    id: 'who-can-donate',
    title: 'Who Can Donate Blood?',
    points: [
      'Any healthy individual between the ages of 18 and 60 can donate blood.',
      'Donors must be physically and mentally healthy and free from contagious illnesses.',
      'Your body weight must be at least 50 kg (110 lbs) or more.',
      'You can safely donate blood once every 4 months.',
    ],
    actionLabel: 'Read More',
    href: '/register',
    tone: 'primary',
  },
  {
    kind: 'photo',
    id: 'heart-in-hands',
    src: '/images/heart-in-hands.png',
    alt: 'A gloved hand passing a small red heart into a donor’s open palms.',
  },
  {
    kind: 'card',
    id: 'common-misconceptions',
    title: 'Common Misconceptions',
    points: [
      'Donating blood is not painful at all—you only feel a brief, minor pinch when the needle is inserted.',
      'Donating blood weakens your health—this is a myth. In fact, it reduces heart disease risk and prevents excess iron buildup in the body.',
      'People with diabetes cannot donate blood—this is also a myth, provided they are cleared during health screening…',
    ],
    actionLabel: 'Read More',
    href: '/search',
    tone: 'primary',
  },
  {
    kind: 'photo',
    id: 'blood-bags',
    src: '/images/blood-bags.png',
    alt: 'Labeled blood donation bags filled with blood and arranged with their tubing on a white surface.',
  },
]

export function DonationFactsGrid() {
  return (
    <section
      aria-labelledby='donation-facts-title'
      className='border-t border-border/60 bg-background py-14 sm:py-18 lg:py-22'
    >
      <div className='mx-auto w-full max-w-350 px-4 sm:px-6 lg:px-8'>
        <h2 id='donation-facts-title' className='sr-only'>
          Blood donation facts at a glance
        </h2>

        <div className='home-reveal-stagger grid grid-cols-1 items-stretch gap-0 overflow-hidden rounded-xl border border-border/60 md:grid-cols-2 lg:grid-cols-3'>
          {GRID_CELLS.map((cell) =>
            cell.kind === 'card' ? (
              <FactCard key={cell.id} cell={cell} />
            ) : (
              <PhotoCell key={cell.id} cell={cell} />
            )
          )}
        </div>
      </div>
    </section>
  )
}

function FactCard({ cell }: { cell: Extract<GridCell, { kind: 'card' }> }) {
  return (
    <article
      id={cell.id}
      className='home-reveal flex h-full scroll-mt-32 flex-col justify-between gap-8 bg-background p-6 transition-colors duration-200 hover:bg-muted/20 sm:p-10 lg:p-12'
    >
      <div>
        <h3 className='home-reveal font-heading text-h3 font-semibold text-balance text-foreground'>
          {cell.title}
        </h3>

        <ul className='home-reveal-stagger mt-6 flex flex-col gap-3.5'>
          {cell.points.map((point) => (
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
        {cell.actionLabel}
        <CircleArrowRight className='size-4.5' aria-hidden='true' />
      </Link>
    </article>
  )
}

function PhotoCell({ cell }: { cell: Extract<GridCell, { kind: 'photo' }> }) {
  return (
    <div className='home-reveal group relative min-h-[280px] overflow-hidden bg-muted'>
      <Image
        src={cell.src}
        alt={cell.alt}
        fill
        sizes='(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw'
        className='object-cover object-center transition-transform duration-700 group-hover:scale-105 motion-reduce:transform-none motion-reduce:transition-none'
      />
    </div>
  )
}
