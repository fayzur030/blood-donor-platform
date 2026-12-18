'use client'

import { useState } from 'react'
import { ShieldAlert, Users } from 'lucide-react'

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { useDashboard } from '@/features/dashboards/components/dashboard-context'
import { EmptyState } from '@/features/dashboards/components/dashboard-shared'
import type { AccountStatus } from '@/features/dashboards/types'
import { cn } from '@/lib/utils'

const STATUS_FILTERS: Array<'all' | AccountStatus> = ['all', 'active', 'blocked']

export default function AllUsersPage() {
  const { role } = useDashboard()
  const [statusFilter, setStatusFilter] = useState<'all' | AccountStatus>('all')

  if (role !== 'admin') {
    return (
      <Card className='border-border/80 bg-card shadow-none'>
        <CardContent className='pt-6'>
          <EmptyState
            icon={ShieldAlert}
            title='Administrator access required'
            description='User management is restricted to administrator accounts. Use the sidebar to return to your dashboard.'
          />
        </CardContent>
      </Card>
    )
  }

  return (
    <div className='space-y-6'>
      <div>
        <h1 className='font-heading text-2xl font-semibold tracking-tight text-foreground'>
          All Users
        </h1>
        <p className='mt-1 text-body-sm text-muted-foreground'>
          Manage registered donors, volunteers, and administrators.
        </p>
      </div>

      <Card className='border-border/80 bg-card shadow-none'>
        <CardHeader className='flex flex-col justify-between gap-4 border-b border-border/60 pb-4 sm:flex-row sm:items-center'>
          <div>
            <CardTitle className='font-heading text-lg font-semibold'>
              User Directory
            </CardTitle>
            <CardDescription>
              Filter accounts by status or update user roles and access.
            </CardDescription>
          </div>

          <div className='flex flex-wrap items-center gap-1.5'>
            {STATUS_FILTERS.map((status) => (
              <button
                key={status}
                type='button'
                onClick={() => setStatusFilter(status)}
                className={cn(
                  'rounded-full border px-3 py-1 text-xs font-medium capitalize transition-colors',
                  statusFilter === status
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
            icon={Users}
            title='No user records loaded'
            description={
              statusFilter === 'all'
                ? 'Registered users and their roles will appear here once the admin users API is connected.'
                : `No users currently match the "${statusFilter}" status filter.`
            }
          />
        </CardContent>
      </Card>
    </div>
  )
}
