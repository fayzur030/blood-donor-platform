'use client'

import { useLocale, useTranslations } from 'next-intl'
import { RotateCcw } from 'lucide-react'

import { BANGLADESH_DISTRICTS } from '@shared/bangladesh-locations'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  getDistrictDisplayName,
  getUpazilaDisplayName,
} from '@/features/auth/data/bangladesh-locations-bn'
import { BLOOD_GROUPS, formatBloodGroup } from '@/lib/blood-groups'
import type { AppLocale } from '@/i18n/routing'
import type {
  EmergencyRequestFilters,
  EmergencyUrgencyLevel,
} from '@/types/donation'

const URGENCY_LEVELS: EmergencyUrgencyLevel[] = [
  'critical',
  'urgent',
  'normal',
]

export function EmergencyRequestsFilters({
  filters,
  onChange,
  onReset,
  isLoading,
}: {
  filters: EmergencyRequestFilters
  onChange: (filters: EmergencyRequestFilters) => void
  onReset: () => void
  isLoading: boolean
}) {
  const locale = useLocale() as AppLocale
  const t = useTranslations('EmergencyRequests.filters')
  const tUrgency = useTranslations('EmergencyRequests.urgency')
  const selectedDistrict = BANGLADESH_DISTRICTS.find(
    (item) => item.name === filters.district
  )
  const upazilas = selectedDistrict?.upazilas ?? []
  const hasFilters = Boolean(
    filters.bloodGroup || filters.district || filters.upazila || filters.urgencyLevel
  )

  return (
    <section
      aria-label={t('ariaLabel')}
      className='rounded-2xl border border-border/80 bg-card p-4 shadow-sm sm:p-5'
    >
      <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-4'>
        <div className='space-y-2'>
          <Label htmlFor='emergency-blood-group'>{t('bloodGroup')}</Label>
          <Select
            value={filters.bloodGroup ?? ''}
            onValueChange={(value) =>
              onChange({ ...filters, bloodGroup: value || undefined })
            }
            disabled={isLoading}
          >
            <SelectTrigger id='emergency-blood-group' className='min-h-11'>
              <SelectValue placeholder={t('allBloodGroups')}>
                {(value: string) => (value ? formatBloodGroup(value) : t('allBloodGroups'))}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              {BLOOD_GROUPS.map((group) => (
                <SelectItem key={group} value={group}>
                  {formatBloodGroup(group)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className='space-y-2'>
          <Label htmlFor='emergency-district'>{t('district')}</Label>
          <Select
            value={filters.district ?? ''}
            onValueChange={(value) =>
              onChange({
                ...filters,
                district: value || undefined,
                upazila: undefined,
              })
            }
            disabled={isLoading}
          >
            <SelectTrigger id='emergency-district' className='min-h-11'>
              <SelectValue placeholder={t('allDistricts')}>
                {(value: string) =>
                  value ? getDistrictDisplayName(value, locale) : t('allDistricts')
                }
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              {BANGLADESH_DISTRICTS.map((district) => (
                <SelectItem key={district.name} value={district.name}>
                  {getDistrictDisplayName(district.name, locale)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className='space-y-2'>
          <Label htmlFor='emergency-upazila'>{t('upazila')}</Label>
          <Select
            value={filters.upazila ?? ''}
            onValueChange={(value) =>
              onChange({ ...filters, upazila: value || undefined })
            }
            disabled={isLoading || !filters.district}
          >
            <SelectTrigger id='emergency-upazila' className='min-h-11'>
              <SelectValue placeholder={t('allUpazilas')}>
                {(value: string) =>
                  value ? getUpazilaDisplayName(value, locale) : t('allUpazilas')
                }
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              {upazilas.map((upazila) => (
                <SelectItem key={upazila} value={upazila}>
                  {getUpazilaDisplayName(upazila, locale)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className='space-y-2'>
          <Label htmlFor='emergency-urgency'>{t('urgency')}</Label>
          <Select
            value={filters.urgencyLevel ?? ''}
            onValueChange={(value) =>
              onChange({
                ...filters,
                urgencyLevel: (value || undefined) as EmergencyUrgencyLevel | undefined,
              })
            }
            disabled={isLoading}
          >
            <SelectTrigger id='emergency-urgency' className='min-h-11'>
              <SelectValue placeholder={t('allUrgencyLevels')}>
                {(value: string) =>
                  value ? tUrgency(value as EmergencyUrgencyLevel) : t('allUrgencyLevels')
                }
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              {URGENCY_LEVELS.map((level) => (
                <SelectItem key={level} value={level}>
                  {tUrgency(level)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {hasFilters && (
        <div className='mt-4 flex justify-end'>
          <Button
            type='button'
            variant='ghost'
            size='sm'
            onClick={onReset}
            disabled={isLoading}
            className='gap-2'
          >
            <RotateCcw className='size-3.5' aria-hidden='true' />
            {t('reset')}
          </Button>
        </div>
      )}
    </section>
  )
}
