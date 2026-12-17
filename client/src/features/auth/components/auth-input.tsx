import type { ComponentProps } from 'react'
import type { LucideIcon } from 'lucide-react'

import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

interface AuthInputProps extends ComponentProps<typeof Input> {
  icon: LucideIcon
}

export function AuthInput({
  icon: Icon,
  className,
  ...props
}: AuthInputProps) {
  return (
    <div className='relative'>
      <Icon
        className='pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground'
        aria-hidden='true'
      />
      <Input
        className={cn('h-11 rounded-md pl-9 text-[0.95rem]', className)}
        {...props}
      />
    </div>
  )
}
