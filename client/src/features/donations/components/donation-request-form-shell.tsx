'use client'

import type { FormEventHandler, ReactNode } from 'react'
import { useTranslations } from 'next-intl'
import { LoaderCircle, PlusCircle, ShieldAlert } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { useDashboard } from '@/features/dashboards/components/dashboard-context'
import { AccountStatusBadge } from '@/features/dashboards/components/dashboard-shared'
import { ROLE_META } from '@/features/dashboards/nav-config'

interface DonationRequestFormShellProps {
  mode: 'normal' | 'emergency'
  onSubmit: FormEventHandler<HTMLFormElement>
  isSubmitting: boolean
  children: ReactNode
}

export function DonationRequestFormShell({
  mode,
  onSubmit,
  isSubmitting,
  children,
}: DonationRequestFormShellProps) {
  const t = useTranslations('DonationRequestForm')
  const tRoles = useTranslations('Dashboard.roles')
  const { profile, role } = useDashboard()
  const roleMeta = role ? ROLE_META[role] : null
  const isBlocked = profile.status === 'blocked'

  return (
    <div className='space-y-6'>
      <div className='home-reveal rounded-2xl border border-border/70 bg-gradient-to-br from-primary/10 via-card to-card px-5 py-6 sm:px-7 sm:py-8'>
        <p className='mb-2 text-sm font-semibold text-primary'>
          {t('eyebrowNew')}
        </p>
        <h1 className='font-heading text-2xl font-semibold tracking-tight text-foreground'>
          {mode === 'emergency'
            ? t('emergencyCreateTitle')
            : t('createTitle')}
        </h1>
        <p className='mt-2 max-w-2xl text-body-sm leading-relaxed text-muted-foreground'>
          {mode === 'emergency'
            ? t('emergencyCreateDescription')
            : t('createDescription')}
        </p>
      </div>

      {isBlocked ? (
        <Card
          role='alert'
          className='home-reveal overflow-hidden border border-status-blocked-border bg-status-blocked-bg shadow-sm'
        >
          <CardContent className='flex flex-col gap-4 p-5 sm:flex-row sm:items-start sm:p-6'>
            <span
              className='flex size-11 shrink-0 items-center justify-center rounded-full border border-status-blocked-border bg-background/80 text-status-blocked-fg'
              aria-hidden='true'
            >
              <ShieldAlert className='size-5' strokeWidth={1.75} />
            </span>
            <div className='min-w-0'>
              <h2 className='font-heading text-lg font-semibold text-foreground'>
                {t('blockedTitle')}
              </h2>
              <p className='mt-1 text-sm leading-relaxed text-status-blocked-fg'>
                {t('blockedDescription')}
              </p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card className='home-reveal overflow-hidden border-border/80 bg-card shadow-sm'>
          <CardHeader className='border-b border-border/60 bg-muted/20 pb-5'>
            <CardTitle className='font-heading text-lg font-semibold'>
              {t('infoTitle')}
            </CardTitle>
            <CardDescription>
              {t.rich('infoDescription', {
                required: t('required'),
                span: (chunks) => (
                  <span className='font-semibold text-primary'>{chunks}</span>
                ),
              })}
            </CardDescription>
          </CardHeader>

          <CardContent className='pt-6'>
            <form onSubmit={onSubmit} className='space-y-7' noValidate>
              {children}

              <div className='home-reveal flex flex-col-reverse gap-3 border-t border-border/60 pt-5 sm:flex-row sm:items-center sm:justify-between'>
                <p className='text-xs text-muted-foreground'>
                  {t('reviewNotice')}
                </p>
                <Button
                  type='submit'
                  size='lg'
                  className='home-hover-button min-h-11 w-full gap-2 px-6 sm:w-auto'
                  disabled={isSubmitting}
                  aria-busy={isSubmitting}
                >
                  {isSubmitting ? (
                    <>
                      <LoaderCircle
                        className='size-4 animate-spin'
                        aria-hidden='true'
                      />
                      {t('submitting')}
                    </>
                  ) : (
                    <>
                      <PlusCircle className='size-4' aria-hidden='true' />
                      {mode === 'emergency'
                        ? t('submitEmergencyRequest')
                        : t('submitRequest')}
                    </>
                  )}
                </Button>
              </div>
            </form>

            <div className='home-reveal mt-5 border-t border-border/60 pt-4'>
              <h2 className='text-sm font-medium text-foreground'>
                {t('accountInfoTitle')}
              </h2>
              <dl className='mt-3 flex flex-wrap items-center gap-x-6 gap-y-3'>
                <div className='flex items-center gap-2'>
                  <dt className='text-sm text-muted-foreground'>{t('role')}</dt>
                  <dd>
                    {role && roleMeta && (
                      <Badge
                        variant='outline'
                        className={roleMeta.badgeClassName}
                      >
                        {tRoles(role)}
                      </Badge>
                    )}
                  </dd>
                </div>
                <div className='flex items-center gap-2'>
                  <dt className='text-sm text-muted-foreground'>
                    {t('accountStatus')}
                  </dt>
                  <dd>
                    <AccountStatusBadge status={profile.status} />
                  </dd>
                </div>
              </dl>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
