'use client'

import { Link } from '@/i18n/navigation'
import { PlusCircle } from 'lucide-react'
import { useTranslations } from 'next-intl'

import RoleGuard from '@/components/auth/RoleGuard'
import { Button } from '@/components/ui/button'
import { useDashboard } from '@/features/dashboards/components/dashboard-context'
import { RequestWorkQueue } from '@/features/donations/components/request-work-queue'

function AllBloodDonationRequestsContent() {
  const t = useTranslations('Dashboard.allRequestsPage')
  const tDash = useTranslations('Dashboard')
  const { role } = useDashboard()
  const isAdmin = role === 'admin'

  return (
    <div className='space-y-6'>
      <div className='home-reveal flex flex-col justify-between gap-4 sm:flex-row sm:items-center'>
        <div>
          <h1 className='font-heading text-2xl font-semibold tracking-tight text-foreground'>
            {t('title')}
          </h1>
          <p className='mt-1 text-body-sm text-muted-foreground'>
            {isAdmin ? t('adminDescription') : t('volunteerDescription')}
          </p>
        </div>
        {isAdmin && (
          <Button
            render={<Link href='/dashboard/create-donation-request' />}
            className='home-hover-button gap-2 self-start sm:self-auto'
          >
            <PlusCircle className='size-4' aria-hidden='true' />
            {tDash('createDonationRequest')}
          </Button>
        )}
      </div>

      <RequestWorkQueue
        variant='all-requests'
        role={isAdmin ? 'admin' : 'volunteer'}
        title={t('historyTitle')}
        description={t('historyDescription')}
      />
    </div>
  )
}

export default function AllBloodDonationRequestsPage() {
  return (
    <RoleGuard allowedRoles={['admin', 'volunteer']}>
      <AllBloodDonationRequestsContent />
    </RoleGuard>
  )
}
