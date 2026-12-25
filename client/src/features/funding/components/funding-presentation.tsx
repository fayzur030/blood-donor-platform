'use client'

import { AlertCircle, CheckCircle2, Clock, XCircle } from 'lucide-react'
import { useTranslations } from 'next-intl'

import { Badge } from '@/components/ui/badge'
import { formatBdt, formatDate } from '@/i18n/format'
import type { AppLocale } from '@/i18n/routing'
import { cn } from '@/lib/utils'
import type { FundingStatus } from '@/types/funding'

const FUNDING_STATUS_STYLES: Record<
  FundingStatus,
  { className: string; icon: typeof Clock }
> = {
  pending: {
    className:
      'border-status-pending-border bg-status-pending-bg text-status-pending-fg',
    icon: Clock,
  },
  completed: {
    className:
      'border-status-done-border bg-status-done-bg text-status-done-fg',
    icon: CheckCircle2,
  },
  canceled: {
    className:
      'border-status-canceled-border bg-status-canceled-bg text-status-canceled-fg',
    icon: XCircle,
  },
  failed: {
    className:
      'border-status-blocked-border bg-status-blocked-bg text-status-blocked-fg',
    icon: AlertCircle,
  },
}

export function formatBdtAmount(amount: number, locale?: AppLocale) {
  if (locale) {
    return formatBdt(amount, locale)
  }

  return `\u09F3${amount.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

export function formatFundingDate(value?: string, locale?: AppLocale) {
  if (!value) return '\u2014'

  if (locale) {
    return formatDate(value, locale, {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    })
  }

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '\u2014'

  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date)
}

export function FundingStatusBadge({ status }: { status: FundingStatus }) {
  const tStatus = useTranslations('Status.funding')
  const config = FUNDING_STATUS_STYLES[status]
  const Icon = config.icon

  return (
    <Badge
      variant='outline'
      className={cn(
        'gap-1.5 rounded-full px-2.5 py-0.5 font-medium',
        config.className
      )}
    >
      <Icon className='size-3' aria-hidden='true' />
      <span>{tStatus(status)}</span>
    </Badge>
  )
}
