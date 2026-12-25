'use client'

import { useSyncExternalStore } from 'react'
import { useTranslations } from 'next-intl'
import { MonitorIcon, MoonIcon, SunIcon } from 'lucide-react'
import { useTheme } from 'next-themes'

import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/utils'

const THEME_OPTIONS = [
  { value: 'light', labelKey: 'light', icon: SunIcon },
  { value: 'dark', labelKey: 'dark', icon: MoonIcon },
  { value: 'system', labelKey: 'system', icon: MonitorIcon },
] as const

type ThemeMode = (typeof THEME_OPTIONS)[number]['value']

const subscribe = () => () => {}
const getClientSnapshot = () => true
const getServerSnapshot = () => false

function useHasHydrated() {
  return useSyncExternalStore(subscribe, getClientSnapshot, getServerSnapshot)
}

type ThemeSwitcherProps = {
  className?: string
}

export function ThemeSwitcher({ className }: ThemeSwitcherProps) {
  const t = useTranslations('Theme')
  const mounted = useHasHydrated()
  const { theme, setTheme } = useTheme()

  const currentTheme: ThemeMode =
    theme === 'light' || theme === 'dark' || theme === 'system'
      ? theme
      : 'system'

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant='outline'
            size='icon'
            aria-label={t('change')}
            className={cn('size-10', className)}
          />
        }
      >
        <SunIcon className='dark:hidden' aria-hidden='true' />
        <MoonIcon className='hidden dark:block' aria-hidden='true' />
      </DropdownMenuTrigger>

      <DropdownMenuContent align='end' className='w-36'>
        <div className='px-2 py-1.5 text-sm font-semibold'>
          {t('appearance')}
        </div>

        <DropdownMenuSeparator />

        <DropdownMenuRadioGroup
          value={mounted ? currentTheme : undefined}
          onValueChange={(value) => setTheme(String(value))}
        >
          {THEME_OPTIONS.map(({ value, labelKey, icon: Icon }) => (
            <DropdownMenuRadioItem key={value} value={value}>
              <Icon aria-hidden='true' />
              {t(labelKey)}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
