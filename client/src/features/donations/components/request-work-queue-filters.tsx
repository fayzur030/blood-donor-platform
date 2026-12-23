import { useId } from 'react'

import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { BLOOD_GROUPS, formatBloodGroup, getBloodGroupAccessibleLabel } from '@/lib/blood-groups'
import { cn } from '@/lib/utils'
import type { BloodGroupFilter, StatusFilter } from './request-work-queue-types'

const STATUS_FILTERS: readonly StatusFilter[] = [
  'All',
  'Pending',
  'inprogress',
  'Done',
  'Canceled',
]

interface RequestWorkQueueFiltersProps {
  selectedStatus: StatusFilter
  selectedBloodGroup: BloodGroupFilter
  isFiltered: boolean
  onStatusChange: (status: StatusFilter) => void
  onBloodGroupChange: (bloodGroup: BloodGroupFilter) => void
  onReset: () => void
  animated?: boolean
}

export function RequestWorkQueueFilters({
  selectedStatus,
  selectedBloodGroup,
  isFiltered,
  onStatusChange,
  onBloodGroupChange,
  onReset,
  animated = false,
}: RequestWorkQueueFiltersProps) {
  const bloodGroupFilterId = useId()
  const statusFilterLabelId = useId()

  return (
    <div className={cn('mb-5 flex flex-col gap-4 border-b border-border/60 pb-5 lg:flex-row lg:items-end lg:justify-between', animated && 'home-reveal')}>
      <div className='space-y-2'>
        <p id={statusFilterLabelId} className='text-label font-medium text-foreground'>
          Status
        </p>
        <div role='group' aria-labelledby={statusFilterLabelId} className='flex flex-wrap items-center gap-1.5'>
          {STATUS_FILTERS.map((status) => (
            <button
              key={status}
              type='button'
              onClick={() => onStatusChange(status)}
              aria-pressed={selectedStatus === status}
              className={cn(
                'min-h-10 cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition-colors md:min-h-0',
                animated && 'home-hover-button',
                selectedStatus === status
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground'
              )}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      <div className='flex flex-wrap items-end gap-3'>
        <div className='space-y-2'>
          <Label htmlFor={bloodGroupFilterId} className='text-label'>Blood group</Label>
          <Select
            value={selectedBloodGroup}
            onValueChange={(value) => onBloodGroupChange((value as BloodGroupFilter) ?? 'All')}
          >
            <SelectTrigger
              id={bloodGroupFilterId}
              className={cn('h-11 w-full min-w-44 transition-colors sm:w-48', animated && 'home-hover-button')}
              aria-label='Filter requests by blood group'
            >
              <SelectValue placeholder='All blood groups' />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value='All'>All blood groups</SelectItem>
              {BLOOD_GROUPS.map((bloodGroup) => (
                <SelectItem key={bloodGroup} value={bloodGroup}>
                  <span aria-hidden='true'>{formatBloodGroup(bloodGroup)}</span>
                  <span className='sr-only'>{getBloodGroupAccessibleLabel(bloodGroup)}</span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {isFiltered && (
          <Button type='button' variant='ghost' size='sm' onClick={onReset} className={cn('h-10', animated && 'home-hover-button')}>
            Reset Filters
          </Button>
        )}
      </div>
    </div>
  )
}
