'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ClipboardList, PlusCircle } from 'lucide-react'

import { buttonVariants } from '@/components/ui/button'
import RoleGuard from '@/components/auth/RoleGuard'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { EmptyState } from '@/features/dashboards/components/dashboard-shared'
import type { DonationRequestStatus } from '@/features/dashboards/types'
import { cn } from '@/lib/utils'

const STATUS_FILTERS: Array<'All' | DonationRequestStatus> = [
  'All',
  'Pending',
  'In Progress',
  'Done',
  'Canceled',
]

function MyDonationRequestsContent() {
  const [selectedStatus, setSelectedStatus] = useState<
    'All' | DonationRequestStatus
  >('All')

  return (
    <div className='space-y-6'>
      <div className='flex flex-col justify-between gap-4 sm:flex-row sm:items-center'>
        <div>
          <h1 className='font-heading text-2xl font-semibold tracking-tight text-foreground'>
            My Donation Requests
          </h1>
          <p className='mt-1 text-body-sm text-muted-foreground'>
            Track, edit, or manage the blood donation requests you have created.
          </p>
        </div>

        <Link
          href='/dashboard/create-donation-request'
          className={cn(
            buttonVariants({ variant: 'default', size: 'default' }),
            'gap-2 self-start sm:self-auto'
          )}
        >
          <PlusCircle className='size-4' aria-hidden='true' />
          Create Donation Request
        </Link>
      </div>

      <Card className='border-border/80 bg-card shadow-none'>
        <CardHeader className='flex flex-col justify-between gap-4 border-b border-border/60 pb-4 sm:flex-row sm:items-center'>
          <div>
            <CardTitle className='font-heading text-lg font-semibold'>
              Request History
            </CardTitle>
            <CardDescription>
              Filter your donation requests by current status.
            </CardDescription>
          </div>

          <div className='flex flex-wrap items-center gap-1.5'>
            {STATUS_FILTERS.map((status) => (
              <button
                key={status}
                type='button'
                onClick={() => setSelectedStatus(status)}
                className={cn(
                  'rounded-full border px-3 py-1 text-xs font-medium transition-colors',
                  selectedStatus === status
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground'
                )}
              >
                {status}
              </button>
            ))}
          </div>
        </CardHeader>

        <CardContent className='pt-6'>
          <EmptyState
            icon={ClipboardList}
            title='No donation requests found'
            description={
              selectedStatus === 'All'
                ? "You haven't created any blood donation requests yet. Create your first request to connect with nearby donors."
                : `You don't have any donation requests with "${selectedStatus}" status.`
            }
            action={
              <Link
                href='/dashboard/create-donation-request'
                className={cn(
                  buttonVariants({ variant: 'default', size: 'sm' }),
                  'gap-2'
                )}
              >
                <PlusCircle className='size-4' aria-hidden='true' />
                Create Donation Request
              </Link>
            }
          />
        </CardContent>
      </Card>
    </div>
  )
}

export default function MyDonationRequestsPage() {
  return (
    <RoleGuard allowedRoles={['donor']}>
      <MyDonationRequestsContent />
    </RoleGuard>
  )
}
