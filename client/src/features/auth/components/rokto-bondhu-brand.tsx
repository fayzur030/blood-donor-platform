import { useTranslations } from 'next-intl'

type RoktoBondhuBrandProps = {
  size?: 'compact' | 'default'
}

export function RoktoBondhuBrand({ size = 'default' }: RoktoBondhuBrandProps) {
  const t = useTranslations('Common.brand')
  const compact = size === 'compact'

  return (
    <div className={`flex items-center ${compact ? 'gap-2' : 'gap-3.5'}`}>
      <span
        className={`flex shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-[0_8px_20px_-8px_color-mix(in_oklab,var(--primary)_70%,transparent)] ${compact ? 'size-10 rounded-xl' : 'size-16'}`}
      >
        <svg
          viewBox='0 0 24 24'
          fill='none'
          aria-hidden='true'
          className={compact ? 'size-5' : 'size-8'}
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
      <span className='min-w-0'>
        <span
          className={`block font-heading font-bold leading-none tracking-[-0.02em] text-foreground ${compact ? 'text-base' : 'text-[1.75rem]'}`}
        >
          Rokto<span className='text-primary'>Bondhu</span>
        </span>
        <span
          className={`block text-muted-foreground ${compact ? 'mt-0.5 text-[0.65rem] lg:mt-0' : 'mt-1.5 text-sm'}`}
        >
          {t('tagline')}
        </span>
      </span>
    </div>
  )
}
