'use client'

import Link from 'next/link'
import { PlusCircle } from 'lucide-react'

import RoleGuard from '@/components/auth/RoleGuard'
import { Button } from '@/components/ui/button'
import { HomepageMotion } from '@/components/home/homepage-motion'
import { useDashboard } from '@/features/dashboards/components/dashboard-context'
import { RequestWorkQueue } from '@/features/donations/components/request-work-queue'

function AllBloodDonationRequestsContent() {
  const { role } = useDashboard()
  const isAdmin = role === 'admin'

  return (
    <HomepageMotion>
      <div className='space-y-6'>
        <div className='home-reveal flex flex-col justify-between gap-4 sm:flex-row sm:items-center'>
          <div>
            <h1 className='font-heading text-2xl font-semibold tracking-tight text-foreground'>
              All Blood Donation Requests
            </h1>
            <p className='mt-1 text-body-sm text-muted-foreground'>
              {isAdmin
                ? 'View, edit, or manage blood donation requests across the platform.'
                : 'View and update the status of all blood donation requests.'}
            </p>
          </div>
          {isAdmin && (
            <Button
              render={<Link href='/dashboard/create-donation-request' />}
              className='home-hover-button gap-2 self-start sm:self-auto'
            >
              <PlusCircle className='size-4' aria-hidden='true' />
              Create Donation Request
            </Button>
          )}
        </div>

        <RequestWorkQueue
          variant='all-requests'
          role={isAdmin ? 'admin' : 'volunteer'}
          title='Request History'
          description='Filter all donation requests by status and blood group.'
        />
      </div>
    </HomepageMotion>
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
