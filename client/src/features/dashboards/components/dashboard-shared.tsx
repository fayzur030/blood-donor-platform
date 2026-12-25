'use client'

import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import {
  Ban,
  CheckCircle2,
  Clock,
  RefreshCw,
  ShieldCheck,
  XCircle,
} from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import type { DonationRequestStatus } from '@/types/donation'
import type { AccountStatus } from '@/types/user'

interface StatCardProps {
  title: string
  value: string | number
  isLoading?: boolean
  description?: string
  icon: LucideIcon
  tone?: 'primary' | 'secondary' | 'amber' | 'neutral'
  className?: string
}

const TONE_CLASSES: Record<NonNullable<StatCardProps['tone']>, string> = {
  primary: 'bg-accent text-accent-foreground',
  secondary: 'bg-secondary/12 text-secondary dark:text-chart-2',
  amber: 'bg-status-pending-bg text-status-pending-fg',
  neutral: 'bg-muted text-muted-foreground',
}

export function StatCard({
  title,
  value,
  isLoading = false,
  description,
  icon: Icon,
  tone = 'primary',
  className,
}: StatCardProps) {
  const tCommon = useTranslations('Dashboard.common')

  return (
    <Card
      className={cn(
        'home-hover-lift h-full border-border/80 bg-card shadow-sm shadow-foreground/[0.025] hover:border-primary/25',
        className
      )}
      aria-busy={isLoading}
    >
      <CardContent className='flex h-full flex-col justify-between gap-4 p-5'>
        <div className='flex items-start justify-between gap-3'>
          <span className='text-body-sm font-medium text-muted-foreground'>
            {title}
          </span>
          <span
            className={cn(
              'flex size-9 shrink-0 items-center justify-center rounded-lg',
              TONE_CLASSES[tone]
            )}
            aria-hidden='true'
          >
            <Icon className='size-[18px]' strokeWidth={1.75} />
          </span>
        </div>

        <div>
          {isLoading ? (
            <div
              role='status'
              aria-label={tCommon('loadingStat', { title: title.toLowerCase() })}
            >
              <Skeleton className='h-[clamp(2rem,4vw,3.25rem)] w-32' />
            </div>
          ) : (
            <p className='font-heading text-metric font-semibold tracking-tight text-foreground tabular-nums'>
              {value}
            </p>
          )}
          {description && (
            <p className='mt-1.5 text-caption text-muted-foreground'>
              {description}
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

const REQUEST_STATUS_STYLES: Record<
  DonationRequestStatus,
  { className: string; icon: LucideIcon }
> = {
  Pending: {
    className:
      'border-status-pending-border bg-status-pending-bg text-status-pending-fg',
    icon: Clock,
  },
  inprogress: {
    className:
      'border-status-inprogress-border bg-status-inprogress-bg text-status-inprogress-fg',
    icon: RefreshCw,
  },
  Done: {
    className:
      'border-status-done-border bg-status-done-bg text-status-done-fg',
    icon: CheckCircle2,
  },
  Canceled: {
    className:
      'border-status-canceled-border bg-status-canceled-bg text-status-canceled-fg',
    icon: XCircle,
  },
}

const REQUEST_STATUS_TRANSLATION_KEY: Record<
  DonationRequestStatus,
  'pending' | 'inprogress' | 'done' | 'canceled'
> = {
  Pending: 'pending',
  inprogress: 'inprogress',
  Done: 'done',
  Canceled: 'canceled',
}

export function RequestStatusBadge({
  status,
  label,
}: {
  status: DonationRequestStatus
  label?: string
}) {
  const tStatus = useTranslations('Status.donationRequest')
  const config = REQUEST_STATUS_STYLES[status]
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
      <span>{label ?? tStatus(REQUEST_STATUS_TRANSLATION_KEY[status])}</span>
    </Badge>
  )
}

export function AccountStatusBadge({ status }: { status: AccountStatus }) {
  const tStatus = useTranslations('Status.user')
  const isBlocked = status === 'blocked'
  const Icon = isBlocked ? Ban : ShieldCheck

  return (
    <Badge
      variant='outline'
      className={cn(
        'gap-1.5 rounded-full px-2.5 py-0.5 font-medium',
        isBlocked
          ? 'border-status-blocked-border bg-status-blocked-bg text-status-blocked-fg'
          : 'border-status-done-border bg-status-done-bg text-status-done-fg'
      )}
    >
      <Icon className='size-3' aria-hidden='true' />
      <span>{tStatus(status)}</span>
    </Badge>
  )
}

interface EmptyStateProps {
  icon: LucideIcon
  title: string
  description: string
  action?: ReactNode
  className?: string
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        'home-reveal flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-muted/25 px-6 py-10 text-center',
        className
      )}
    >
      <span
        className='flex size-12 items-center justify-center rounded-full bg-accent text-accent-foreground'
        aria-hidden='true'
      >
        <Icon className='size-5' strokeWidth={1.75} />
      </span>
      <h3 className='mt-4 font-heading text-base font-semibold text-foreground'>
        {title}
      </h3>
      <p className='mt-1.5 max-w-[44ch] text-body-sm text-muted-foreground'>
        {description}
      </p>
      {action && <div className='mt-5'>{action}</div>}
    </div>
  )
}
