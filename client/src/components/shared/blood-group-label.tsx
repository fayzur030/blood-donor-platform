import type { AppLocale } from '@/i18n/routing'
import { createAppTranslator } from '@/i18n/translate'
import { cn } from '@/lib/utils'
import {
  formatBloodGroup,
  getBloodGroupAccessibleLabel,
} from '@/lib/blood-groups'

interface BloodGroupLabelProps {
  value?: string | null
  emptyLabel?: string
  className?: string
  locale?: AppLocale
}

export function BloodGroupLabel({
  value,
  emptyLabel,
  className,
  locale = 'en',
}: BloodGroupLabelProps) {
  const t = createAppTranslator(locale)
  const displayValue = value
    ? formatBloodGroup(value)
    : (emptyLabel ?? t('Common.notSet'))

  return (
    <span className={className}>
      {value ? (
        <span className='sr-only'>
          {getBloodGroupAccessibleLabel(value, locale)}
        </span>
      ) : null}
      <span aria-hidden={value ? 'true' : undefined}>{displayValue}</span>
    </span>
  )
}

interface BloodGroupChipProps {
  value?: string | null
  emptyLabel?: string
  className?: string
  locale?: AppLocale
}

export function BloodGroupChip({
  value,
  emptyLabel,
  className,
  locale = 'en',
}: BloodGroupChipProps) {
  const t = createAppTranslator(locale)
  const displayValue = value
    ? formatBloodGroup(value)
    : (emptyLabel ?? t('Common.notSet'))

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-md bg-primary/10 px-2 py-0.5 font-heading text-xs font-bold text-primary',
        className
      )}
    >
      <span className='sr-only'>
        {value
          ? getBloodGroupAccessibleLabel(value, locale)
          : displayValue}
      </span>
      <span aria-hidden='true'>{displayValue}</span>
    </span>
  )
}
