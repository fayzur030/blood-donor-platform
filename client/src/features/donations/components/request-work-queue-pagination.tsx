'use client'

import { useLocale, useTranslations } from 'next-intl'

import { formatNumber } from '@/i18n/format'
import { resolveAppLocale } from '@/i18n/locales'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import type { RequestWorkQueuePaginationProps } from './request-work-queue-types'

export function RequestWorkQueuePagination({
  page,
  pagination,
  isLoading,
  startItem,
  endItem,
  onPageChange,
  animated = false,
}: RequestWorkQueuePaginationProps) {
  const t = useTranslations('RequestWorkQueue')
  const tCommon = useTranslations('Dashboard.common')
  const locale = resolveAppLocale(useLocale())

  return (
    <nav
      aria-label={t('paginationAria')}
      className={cn('mt-5 flex flex-col items-center justify-between gap-3 border-t border-border/60 pt-4 sm:flex-row', animated && 'home-reveal')}
    >
      <p className='text-xs text-muted-foreground tabular-nums'>
        {t(pagination.total === 1 ? 'showingOne' : 'showingOther', {
          start: formatNumber(startItem, locale),
          end: formatNumber(endItem, locale),
          total: formatNumber(pagination.total, locale),
        })}
      </p>

      <div className='flex items-center gap-2'>
        <Button
          type='button'
          variant='outline'
          size='sm'
          className={cn('min-h-10 md:min-h-7', animated && 'home-hover-button')}
          disabled={page <= 1 || isLoading}
          onClick={() => onPageChange(page - 1)}
        >
          {tCommon('previous')}
        </Button>
        <span className='min-w-20 text-center text-xs font-medium text-muted-foreground tabular-nums'>
          {tCommon('pageOf', {
            page: formatNumber(pagination.page, locale),
            totalPages: formatNumber(pagination.totalPages, locale),
          })}
        </span>
        <Button
          type='button'
          variant='outline'
          size='sm'
          className={cn('min-h-10 md:min-h-7', animated && 'home-hover-button')}
          disabled={page >= pagination.totalPages || isLoading}
          onClick={() => onPageChange(page + 1)}
        >
          {tCommon('next')}
        </Button>
      </div>
    </nav>
  )
}
