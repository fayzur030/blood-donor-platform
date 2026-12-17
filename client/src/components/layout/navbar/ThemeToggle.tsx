'use client'

import { ThemeSwitcher } from '@/components/theme-switcher'
import { cn } from '@/lib/utils'

type ThemeToggleProps = {
  className?: string
}

export function ThemeToggle({ className }: ThemeToggleProps) {
  return (
    <ThemeSwitcher
      className={cn(
        'size-8 border-white/25 bg-white/10 text-white shadow-none hover:bg-white/15 hover:text-white dark:border-white/25 dark:bg-white/10 dark:hover:bg-white/15',
        className
      )}
    />
  )
}
