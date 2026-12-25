'use client'

import { useTranslations } from 'next-intl'
import { AlertTriangle, Clock3, Droplets } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import type { EmergencyUrgencyLevel } from '@/types/donation'

const URGENCY_STYLES: Record<
  EmergencyUrgencyLevel,
  { className: string; icon: typeof AlertTriangle }
> = {
  critical: {
    className:
      'border-destructive/40 bg-destructive/10 text-destructive',
    icon: AlertTriangle,
  },
  urgent: {
    className:
      'border-status-pending-border bg-status-pending-bg text-status-pending-fg',
    icon: Clock3,
  },
  normal: {
    className:
      'border-secondary/30 bg-secondary/10 text-secondary dark:text-chart-2',
    icon: Droplets,
  },
}

export function EmergencyUrgencyBadge({
  level,
  className,
}: {
  level: EmergencyUrgencyLevel
  className?: string
}) {
  const t = useTranslations('EmergencyRequests.urgency')
  const config = URGENCY_STYLES[level]
  const Icon = config.icon

  return (
    <Badge
      variant='outline'
      className={cn(
        'gap-1.5 rounded-full px-2.5 py-0.5 font-medium',
        config.className,
        className
      )}
    >
      <Icon className='size-3' aria-hidden='true' />
      <span>{t(level)}</span>
    </Badge>
  )
}
