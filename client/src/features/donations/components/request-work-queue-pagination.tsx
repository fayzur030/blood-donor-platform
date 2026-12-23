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
  return (
    <nav
      aria-label='Donation request pagination'
      className={cn('mt-5 flex flex-col items-center justify-between gap-3 border-t border-border/60 pt-4 sm:flex-row', animated && 'home-reveal')}
    >
      <p className='text-xs text-muted-foreground tabular-nums'>
        Showing {startItem}-{endItem} of {pagination.total}{' '}
        {pagination.total === 1 ? 'request' : 'requests'}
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
          Previous
        </Button>
        <span className='min-w-20 text-center text-xs font-medium text-muted-foreground tabular-nums'>
          Page {pagination.page} of {pagination.totalPages}
        </span>
        <Button
          type='button'
          variant='outline'
          size='sm'
          className={cn('min-h-10 md:min-h-7', animated && 'home-hover-button')}
          disabled={page >= pagination.totalPages || isLoading}
          onClick={() => onPageChange(page + 1)}
        >
          Next
        </Button>
      </div>
    </nav>
  )
}
