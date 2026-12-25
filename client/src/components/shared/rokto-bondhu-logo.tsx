'use client'

import type { CSSProperties } from 'react'
import { useTranslations } from 'next-intl'

import { cn } from '@/lib/utils'

export interface RoktoBondhuLogoProps {
  className?: string
  /** Show the tagline below the brand name. @default true */
  showTagline?: boolean
  /** Icon size in pixels. @default 64 */
  iconSize?: number
}

export function RoktoBondhuLogo({
  className,
  showTagline = true,
  iconSize = 64,
}: RoktoBondhuLogoProps) {
  const t = useTranslations('Common.brand')
  const markStyle: CSSProperties = {
    width: iconSize,
    height: iconSize,
  }

  return (
    <div
      className={cn(
        'inline-flex items-center gap-3.5 text-foreground',
        className
      )}
      aria-label={t('logoAria')}
      role='img'
    >
      <span
        className='flex shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-[0_8px_20px_-8px_color-mix(in_oklab,var(--primary)_70%,transparent)]'
        style={markStyle}
        aria-hidden='true'
      >
        <svg
          viewBox='0 0 24 24'
          fill='none'
          xmlns='http://www.w3.org/2000/svg'
          className='size-1/2'
        >
          <path
            d='M12 2.2C12 2.2 5 9.9 5 14.4a7 7 0 1 0 14 0C19 9.9 12 2.2 12 2.2Z'
            fill='currentColor'
          />
          <path
            d='M12 17.6c-1.85-1.6-3.05-2.75-3.05-4.2a1.75 1.75 0 0 1 3.05-1 1.75 1.75 0 0 1 3.05 1c0 1.45-1.2 2.6-3.05 4.2Z'
            className='fill-primary'
          />
        </svg>
      </span>

      <span className='flex min-w-0 flex-col justify-center'>
        <span className='font-heading text-[1.75rem] font-bold leading-none tracking-[-0.02em] text-foreground'>
          Rokto<span className='text-primary'>Bondhu</span>
        </span>

        {showTagline && (
          <span className='mt-1.5 block text-sm text-muted-foreground'>
            {t('tagline')}
          </span>
        )}
      </span>
    </div>
  )
}
