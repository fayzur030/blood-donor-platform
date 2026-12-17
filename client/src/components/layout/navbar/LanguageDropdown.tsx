'use client'

import { ChevronDown, Globe } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { LANGUAGES, type Language } from './nav-config'

type LanguageDropdownProps = {
  value: Language
  onChange: (value: Language) => void
}

export function LanguageDropdown({ value, onChange }: LanguageDropdownProps) {
  const selected = LANGUAGES.find((option) => option.value === value) ?? LANGUAGES[0]

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className='flex items-center gap-1.5 whitespace-nowrap text-white/90 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70'
        aria-label={'Selected language: ' + selected.label}
      >
        <Globe className='size-3.5 shrink-0' aria-hidden='true' />
        <span>{selected.label}</span>
        <ChevronDown className='size-3.5 shrink-0 opacity-90' aria-hidden='true' />
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end' className='min-w-32'>
        <DropdownMenuRadioGroup
          value={value}
          onValueChange={(nextValue) => {
            const next = LANGUAGES.find((option) => option.value === nextValue)
            if (next) onChange(next.value)
          }}
        >
          {LANGUAGES.map((option) => (
            <DropdownMenuRadioItem key={option.value} value={option.value}>
              {option.label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
