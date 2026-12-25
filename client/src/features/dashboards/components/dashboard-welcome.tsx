'use client'

import type { ReactNode } from 'react'
import { Droplet, MapPin } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'

import { Badge } from '@/components/ui/badge'
import { BloodGroupLabel } from '@/components/shared/blood-group-label'
import { Card, CardContent } from '@/components/ui/card'
import { getLocationDisplayName } from '@/features/auth/data/bangladesh-locations-bn'
import { resolveAppLocale } from '@/i18n/locales'
import { ROLE_META } from '../nav-config'
import type { DashboardProfile, DashboardRole } from '@/types/user'

interface DashboardWelcomeProps {
  userName: string
  role: DashboardRole
  profile: DashboardProfile
  action?: ReactNode
}

export function DashboardWelcome({
  userName,
  role,
  profile,
  action,
}: DashboardWelcomeProps) {
  const t = useTranslations('Dashboard')
  const locale = resolveAppLocale(useLocale())
  const roleMeta = ROLE_META[role]
  const roleLabel = t(`roles.${role}`)
  const locationText = getLocationDisplayName(
    profile.upazila,
    profile.district,
    locale
  )

  return (
    <Card className='dashboard-welcome-card relative overflow-hidden border-border/80 bg-gradient-to-br from-card via-card to-primary/[0.035] shadow-sm'>
      <CardContent className='relative flex flex-col justify-between gap-5 p-5 sm:p-7 lg:flex-row lg:items-center'>
        <div className='min-w-0 space-y-2'>
          <div className='flex flex-wrap items-center gap-2'>
            <Badge
              variant='outline'
              className={roleMeta.badgeClassName}
            >
              {t('roleDashboard', { role: roleLabel })}
            </Badge>

            {profile.bloodGroup && (
              <Badge
                variant='outline'
                className='gap-1 border-primary/20 bg-primary/5 text-primary'
              >
                <Droplet className='size-3' aria-hidden='true' />
                <BloodGroupLabel value={profile.bloodGroup} locale={locale} />
              </Badge>
            )}

            {locationText && (
              <span className='inline-flex items-center gap-1 text-xs text-muted-foreground'>
                <MapPin className='size-3.5' aria-hidden='true' />
                <span>{locationText}</span>
              </span>
            )}
          </div>

          <h1 className='font-heading text-2xl font-semibold tracking-tight text-foreground sm:text-3xl'>
            {t('welcomeHeading', { name: userName })} <span aria-hidden='true'>👋</span>
          </h1>

          <p className='max-w-[62ch] text-body-sm text-muted-foreground sm:text-body'>
            {t(`roleSubtitles.${role}`)}
          </p>
        </div>

        {action && <div className='shrink-0'>{action}</div>}
      </CardContent>
    </Card>
  )
}
