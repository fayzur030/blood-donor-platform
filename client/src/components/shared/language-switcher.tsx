'use client'

import { ChevronDown, Globe } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'

import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { usePathname, useRouter } from '@/i18n/navigation'
import { APP_LOCALES, getLocaleOption, isAppLocale } from '@/i18n/locales'
import { buildLocaleSwitchHref } from '@/i18n/redirects'
import { cn } from '@/lib/utils'

type LanguageSwitcherProps = {
  align?: 'start' | 'end'
  className?: string
  compact?: boolean
  onLocaleChange?: () => void
  tone?: 'default' | 'inverse'
}

const INVERSE_TRIGGER_CLASS =
  'h-8 gap-1.5 rounded-md border-white/25 bg-white/10 px-2 text-white shadow-none hover:bg-white/15 hover:text-white focus-visible:border-white/60 focus-visible:ring-white/40 aria-expanded:bg-white/15 aria-expanded:text-white dark:border-white/25 dark:bg-white/10 dark:hover:bg-white/15'

const DEFAULT_TRIGGER_CLASS =
  'h-10 gap-2 rounded-lg border-border bg-background px-3 text-foreground shadow-none hover:bg-muted hover:text-foreground focus-visible:ring-ring'

export function LanguageSwitcher({
  align = 'end',
  className,
  compact = false,
  onLocaleChange,
  tone = 'default',
}: LanguageSwitcherProps) {
  const locale = useLocale()
  const t = useTranslations('LanguageSwitcher')
  const pathname = usePathname()
  const router = useRouter()
  const selected = getLocaleOption(locale)
  const triggerLabel = t('triggerLabel', {
    language: `${selected.label} (${selected.code})`,
  })

  const handleLocaleChange = (nextValue: unknown) => {
    if (!isAppLocale(nextValue)) return

    if (nextValue === locale) {
      onLocaleChange?.()
      return
    }

    const href = buildLocaleSwitchHref(
      pathname || '/',
      window.location.search,
      window.location.hash
    )

    // next-intl's locale-aware router prefixes the href with the selected
    // locale and keeps the NEXT_LOCALE cookie in sync for future requests.
    router.replace(href, {locale: nextValue})
    onLocaleChange?.()
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            type='button'
            variant={tone === 'inverse' ? 'ghost' : 'outline'}
            aria-label={triggerLabel}
            title={triggerLabel}
            className={cn(
              'shrink-0 whitespace-nowrap',
              tone === 'inverse' ? INVERSE_TRIGGER_CLASS : DEFAULT_TRIGGER_CLASS,
              compact && 'w-11 justify-center gap-1 px-0',
              className
            )}
          />
        }
      >
        {!compact && (
          <Globe className='size-4 shrink-0' aria-hidden='true' />
        )}
        {!compact && (
          <span lang={selected.value} className='font-medium'>
            {selected.label}
          </span>
        )}
        <span
          className={cn(
            'rounded px-1.5 py-0.5 text-[0.65rem] leading-none font-semibold tracking-wide',
            tone === 'inverse'
              ? 'bg-white/10 text-white/85'
              : 'bg-muted text-muted-foreground'
          )}
        >
          {selected.code}
        </span>
        <ChevronDown
          className='size-3.5 shrink-0 opacity-70'
          aria-hidden='true'
        />
      </DropdownMenuTrigger>

      <DropdownMenuContent align={align} sideOffset={6} className='w-48'>
        <DropdownMenuGroup>
          <DropdownMenuLabel className='px-2 py-1.5'>
            {t('label')}
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuRadioGroup
          value={locale}
          onValueChange={handleLocaleChange}
        >
          {APP_LOCALES.map((option) => (
            <DropdownMenuRadioItem
              key={option.value}
              value={option.value}
              className='cursor-pointer py-2'
            >
              <span className='flex items-center gap-2'>
                <span lang={option.value} className='font-medium'>
                  {option.label}
                </span>
                <span className='rounded bg-muted px-1.5 py-0.5 text-[0.65rem] leading-none font-semibold tracking-wide text-muted-foreground'>
                  {option.code}
                </span>
              </span>
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
