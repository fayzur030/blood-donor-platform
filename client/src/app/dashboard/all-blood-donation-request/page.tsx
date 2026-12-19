'use client'

import RoleGuard from '@/components/auth/RoleGuard'
import { useDashboard } from '@/features/dashboards/components/dashboard-context'
import { RequestWorkQueue } from '@/features/donations/components/request-work-queue'

function AllBloodDonationRequestsContent() {
  const { role } = useDashboard()
  const isAdmin = role === 'admin'

  return (
    <div className='space-y-6'>
      <div>
        <h1 className='font-heading text-2xl font-semibold tracking-tight text-foreground'>
          All Blood Donation Requests
        </h1>
        <p className='mt-1 text-body-sm text-muted-foreground'>
          {isAdmin
            ? 'View, edit, or manage blood donation requests across the platform.'
            : 'View all blood donation requests and update their statuses only.'}
        </p>
      </div>

      <RequestWorkQueue
        variant='all-requests'
        role={isAdmin ? 'admin' : 'volunteer'}
        title='Request History'
        description='Filter all donation requests by status and blood group.'
      />
    </div>
  )
}

export default function AllBloodDonationRequestsPage() {
  return (
    <RoleGuard
      allowedRoles={['admin', 'volunteer']}
      requireActiveRoles={['admin', 'volunteer']}
    >
      <AllBloodDonationRequestsContent />
    </RoleGuard>
  )
}
