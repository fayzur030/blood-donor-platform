'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Droplet, House, Users } from 'lucide-react'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { cn } from '@/lib/utils'
import { NAV_LINKS, isActivePath } from './nav-config'
import Image from 'next/image'
import logoImage from '@/assets/BloodLink Donation Logo.png'

const ICONS = {
  '/': House,
  '/donation-requests': Droplet,
  '/search': Users,
} as const

type MobileMenuProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function MobileMenu({ open, onOpenChange }: MobileMenuProps) {
  const pathname = usePathname()

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side='right' className='w-[85vw] max-w-sm p-0'>
        <SheetHeader className='border-b border-border/60 px-5 py-4 pr-12'>
          <SheetTitle className='flex items-center'>
            <Image
              src={logoImage}
              alt='BloodBridge'
              width={160}
              height={40}
              className='h-8 w-auto'
            />
          </SheetTitle>
        </SheetHeader>

        <div className='px-5 py-5'>
          <nav aria-label='Mobile primary' className='flex flex-col gap-1'>
            {NAV_LINKS.map(({ href, label }) => {
              const active = isActivePath(pathname, href)
              const Icon = ICONS[href]
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? 'page' : undefined}
                  onClick={() => onOpenChange(false)}
                  className={cn(
                    'flex items-center gap-3 rounded-md px-3 py-2.5 font-heading text-sm font-medium transition-colors',
                    active
                      ? 'bg-primary/6 text-primary'
                      : 'text-foreground/85 hover:bg-muted hover:text-primary'
                  )}
                >
                  <Icon
                    className='size-[18px] shrink-0'
                    aria-hidden='true'
                    strokeWidth={1.8}
                  />
                  <span>{label}</span>
                </Link>
              )
            })}
          </nav>
        </div>
      </SheetContent>
    </Sheet>
  )
}
