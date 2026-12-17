'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Droplet, House, Users } from 'lucide-react'
import { cn } from '@/lib/utils'
import { NAV_LINKS, isActivePath } from './nav-config'

const ICONS = {
  '/': House,
  '/donation-requests': Droplet,
  '/search': Users,
} as const

export function DesktopNavLinks() {
  const pathname = usePathname()

  return (
    <nav
      aria-label='Primary'
      className='hidden items-center justify-center gap-1 justify-self-center md:flex lg:gap-2'
    >
      {NAV_LINKS.map(({ href, label }) => {
        const active = isActivePath(pathname, href)
        const Icon = ICONS[href]
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'group relative inline-flex items-center gap-2 px-3 py-2 font-heading text-sm font-medium transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
              active ? 'text-primary' : 'text-foreground/80 hover:text-primary'
            )}
          >
            <Icon
              className={cn(
                'size-[18px] shrink-0 transition-colors duration-200',
                active ? 'text-primary' : 'text-muted-foreground group-hover:text-primary'
              )}
              aria-hidden='true'
              strokeWidth={1.8}
            />
            <span className='whitespace-nowrap'>{label}</span>
            <span
              aria-hidden='true'
              className={cn(
                'absolute inset-x-3 -bottom-3.5 h-px bg-primary transition-all duration-200',
                active ? 'scale-x-100 opacity-100' : 'scale-x-0 opacity-0 group-hover:scale-x-100 group-hover:opacity-60'
              )}
            />
          </Link>
        )
      })}
    </nav>
  )
}
