'use client'

import { useTranslations } from 'next-intl'

import { Link, usePathname } from '@/i18n/navigation'

import { cn } from '@/lib/utils'
import { NAV_LINKS, isActivePath } from './nav-config'

export function DesktopNavLinks() {
  const pathname = usePathname()
  const t = useTranslations('Navigation')

  return (
    <nav
      aria-label={t('primary')}
      className='hidden items-center justify-center gap-1 justify-self-center lg:flex lg:gap-2'
    >
      {NAV_LINKS.map(({ href, labelKey }) => {
        const active = isActivePath(pathname, href)

        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'group relative inline-flex items-center gap-2 px-3 font-heading text-sm font-medium transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
              active
                ? 'text-primary'
                : 'text-[#111626] dark:text-foreground/80 hover:text-primary'
            )}
          >
            <span className='whitespace-nowrap'>{t(labelKey)}</span>
            <span
              aria-hidden='true'
              className={cn(
                'absolute inset-x-3 -bottom-1 h-px bg-primary transition-all duration-200',
                active
                  ? 'scale-x-100 opacity-100'
                  : 'scale-x-0 opacity-0 group-hover:scale-x-100 group-hover:opacity-60'
              )}
            />
          </Link>
        )
      })}
    </nav>
  )
}
