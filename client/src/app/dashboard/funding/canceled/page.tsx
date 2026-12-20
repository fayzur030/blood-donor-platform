'use client'

import Link from 'next/link'
import { Wallet, XCircle } from 'lucide-react'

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
          Payment canceled
        </CardTitle>
        <CardDescription>
          Stripe Checkout was canceled. No payment was completed.
        </CardDescription>
      </CardHeader>
      <CardContent className='pt-6 text-center'>
        <Link
          href='/dashboard/funding'
          className={buttonVariants({ variant: 'default', size: 'default' })}
        >
          <Wallet className='size-4' aria-hidden='true' />
          Return to Funding
        </Link>
      </CardContent>
    </Card>
  )
}

export default function PaymentCanceledPage() {
  return (
    <RoleGuard
      allowedRoles={['admin', 'donor', 'volunteer']}
      requireActiveRoles={['admin', 'donor', 'volunteer']}
    >
      <PaymentCanceledContent />
    </RoleGuard>
  )
}
