'use client'

import { useTranslations } from 'next-intl'
import { CheckCircle2, XCircle } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import type { DonorResponseStatus } from '@/types/donation'

const RESPONSE_STYLES: Record<DonorResponseStatus, string> = {
  accepted:
    'border-status-done-border bg-status-done-bg text-status-done-fg',
  rejected:
    'border-status-canceled-border bg-status-canceled-bg text-status-canceled-fg',
}

export function DonorResponseBadge({
  status,
  className,
}: {
  status: DonorResponseStatus
  className?: string
}) {
  const t = useTranslations('EmergencyRequests.responses')
  const Icon = status === 'accepted' ? CheckCircle2 : XCircle

  return (
    <Badge
      variant='outline'
      className={cn(
        'gap-1.5 rounded-full px-2.5 py-0.5 font-medium',
        RESPONSE_STYLES[status],
        className
      )}
    >
      <Icon className='size-3' aria-hidden='true' />
      <span>{t(status)}</span>
    </Badge>
  )
}
