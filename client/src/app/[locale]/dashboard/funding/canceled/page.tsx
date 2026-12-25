'use client'

import { Link } from '@/i18n/navigation'
import { Wallet, XCircle } from 'lucide-react'
import { useTranslations } from 'next-intl'

import RoleGuard from '@/components/auth/RoleGuard'
import { buttonVariants } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'

function PaymentCanceledContent() {
  const t = useTranslations('PaymentResult')

  return (
    <Card className='mx-auto max-w-2xl border-border/80 bg-card shadow-none'>
      <CardHeader className='border-b border-border/60 pb-4 text-center'>
        <div className='mx-auto flex size-14 items-center justify-center rounded-full bg-status-canceled-bg'>
          <XCircle
            className='size-7 text-status-canceled-fg'
            aria-hidden='true'
          />
        </div>
        <CardTitle className='mt-4 font-heading text-xl font-semibold'>
          {t('canceledTitle')}
        </CardTitle>
        <CardDescription>
          {t('canceledPageDescription')}
        </CardDescription>
      </CardHeader>
      <CardContent className='pt-6 text-center'>
        <Link
          href='/dashboard/funding'
          className={buttonVariants({ variant: 'default', size: 'default' })}
        >
          <Wallet className='size-4' aria-hidden='true' />
          {t('returnToFunding')}
        </Link>
      </CardContent>
    </Card>
  )
}

export default function PaymentCanceledPage() {
  return (
    <RoleGuard allowedRoles={['admin', 'donor', 'volunteer']}>
      <PaymentCanceledContent />
    </RoleGuard>
  )
}
