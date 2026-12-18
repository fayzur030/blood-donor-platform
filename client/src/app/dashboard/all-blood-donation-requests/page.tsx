'use client'

import { useState } from 'react'
import { Droplets } from 'lucide-react'

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import RoleGuard from '@/components/auth/RoleGuard'
import { useDashboard } from '@/features/dashboards/components/dashboard-context'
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

function AllBloodDonationRequestsContent() {
  const { role } = useDashboard()
  const [selectedStatus, setSelectedStatus] = useState<
    'All' | DonationRequestStatus
  >('All')

  return (
    <div className='space-y-6'>
      <div>
        <h1 className='font-heading text-2xl font-semibold tracking-tight text-foreground'>
          All Blood Donation Requests
        </h1>
        <p className='mt-1 text-body-sm text-muted-foreground'>
          {role === 'admin'
            ? 'View and manage all blood donation requests across the platform.'
            : 'View all blood donation requests and update their statuses.'}
        </p>
      </div>

      <Card className='border-border/80 bg-card shadow-none'>
        <CardHeader className='flex flex-col justify-between gap-4 border-b border-border/60 pb-4 sm:flex-row sm:items-center'>
          <div>
            <CardTitle className='font-heading text-lg font-semibold'>
              Platform Requests
            </CardTitle>
            <CardDescription>
              Filter requests by status to coordinate donations efficiently.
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
            icon={Droplets}
            title='No blood donation requests yet'
            description={
              selectedStatus === 'All'
                ? 'All platform blood donation requests will be listed here once backend request endpoints are connected.'
                : `No blood donation requests currently match the "${selectedStatus}" filter.`
            }
          />
        </CardContent>
      </Card>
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
