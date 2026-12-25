'use client'

import { type ComponentProps, useState } from 'react'
import { useTranslations } from 'next-intl'
import { Eye, EyeOff, type LucideIcon } from 'lucide-react'

import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

interface PasswordInputProps extends Omit<ComponentProps<typeof Input>, 'type'> {
  icon: LucideIcon
  toggleFieldLabel?: 'password' | 'confirmPassword'
}

export function PasswordInput({
  icon: Icon,
  toggleFieldLabel = 'password',
  className,
  ...props
}: PasswordInputProps) {
  const t = useTranslations('Auth.passwordToggle')
  const [showPassword, setShowPassword] = useState(false)

  return (
    <div className='relative'>
      <Icon
        className='pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground'
        aria-hidden='true'
      />
      <Input
        type={showPassword ? 'text' : 'password'}
        className={cn(
          'h-11 rounded-md pr-10 pl-9 text-[0.95rem]',
          className
        )}
        {...props}
      />
      <button
        type='button'
        onClick={() => setShowPassword((current) => !current)}
        className='absolute top-1/2 right-2 inline-flex size-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
        aria-label={t(showPassword ? 'hide' : 'show', {
          field: t(toggleFieldLabel),
        })}
        aria-pressed={showPassword}
      >
        {showPassword ? (
          <Eye className='size-4' aria-hidden='true' />
        ) : (
          <EyeOff className='size-4' aria-hidden='true' />
        )}
      </button>
    </div>
  )
}
