import { cn } from '@/lib/utils'
import {
  formatBloodGroup,
  getBloodGroupAccessibleLabel,
} from '@/lib/blood-groups'

interface BloodGroupLabelProps {
  value?: string | null
  emptyLabel?: string
  className?: string
}

export function BloodGroupLabel({
  value,
  emptyLabel = 'Not set',
  className,
}: BloodGroupLabelProps) {
  const displayValue = value ? formatBloodGroup(value) : emptyLabel

  return (
    <span className={className}>
      {value ? (
        <span className='sr-only'>{getBloodGroupAccessibleLabel(value)}</span>
      ) : null}
      <span aria-hidden={value ? 'true' : undefined}>{displayValue}</span>
    </span>
  )
}

interface BloodGroupChipProps {
  value?: string | null
  emptyLabel?: string
  className?: string
}

export function BloodGroupChip({
  value,
  emptyLabel = 'Not set',
  className,
}: BloodGroupChipProps) {
  const displayValue = value ? formatBloodGroup(value) : emptyLabel

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-md bg-primary/10 px-2 py-0.5 font-heading text-xs font-bold text-primary',
        className
      )}
    >
      <span className='sr-only'>
        {value ? getBloodGroupAccessibleLabel(value) : emptyLabel}
      </span>
      <span aria-hidden='true'>{displayValue}</span>
    </span>
  )
}
