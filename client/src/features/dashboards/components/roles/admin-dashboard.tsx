'use client'

import Link from 'next/link'
import {
  ArrowRight,
  BarChart3,
  Clock,
  DollarSign,
  Droplets,
  UserCircle,
  Users,
} from 'lucide-react'

import { buttonVariants } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { cn } from '@/lib/utils'
import type { DonationRequestItem, ManagedUserItem } from '../../types'
import { useDashboard } from '../dashboard-context'
import { EmptyState, StatCard } from '../dashboard-shared'
import { DashboardWelcome } from '../dashboard-welcome'

interface AdminDashboardHomeProps {
  totalUsers?: number
  totalFunding?: number
  totalRequests?: number
  recentRequests?: DonationRequestItem[]
  recentUsers?: ManagedUserItem[]
}

export function AdminDashboardHome({
  totalUsers = 0,
  totalFunding = 0,
  totalRequests = 0,
  recentRequests = [],
  recentUsers = [],
}: AdminDashboardHomeProps) {
  const { user, profile } = useDashboard()

  const pendingRequestsCount = recentRequests.filter(
    (r) => r.status === 'Pending'
  ).length

  return (
    <div className='space-y-6'>
      <DashboardWelcome
        userName={user?.name ?? 'Administrator'}
        role='admin'
        profile={profile}
        action={
          <Link
            href='/dashboard/admin/all-users'
            className={cn(
              buttonVariants({ variant: 'default', size: 'lg' }),
              'h-11 gap-2 rounded-lg px-5 font-medium'
            )}
          >
            <Users className='size-4' aria-hidden='true' />
            Manage Users
          </Link>
        }
      />

      {/* Admin Statistics Row (Total Users, Total Funding, Total Requests) */}
      <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4'>
        <StatCard
          title='Total Users'
          value={totalUsers.toLocaleString()}
          description='Registered donors, volunteers & admins'
          icon={Users}
          tone='primary'
        />
        <StatCard
          title='Total Funding'
          value={`$${totalFunding.toLocaleString('en-US', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}`}
          description='Verified Stripe contributions'
          icon={DollarSign}
          tone='secondary'
        />
        <StatCard
          title='Total Donation Requests'
          value={totalRequests.toLocaleString()}
          description='All blood requests across platform'
          icon={Droplets}
          tone='amber'
        />
        <StatCard
          title='Pending Requests'
          value={pendingRequestsCount.toLocaleString()}
          description='Awaiting donor confirmation'
          icon={Clock}
          tone='neutral'
        />
      </div>

      {/* 12-Column Overview: Analytics Slot + Quick Management */}
      <div className='grid grid-cols-1 gap-6 lg:grid-cols-12'>
        <Card className='border-border/80 bg-card shadow-none lg:col-span-7'>
          <CardHeader className='border-b border-border/60 pb-4'>
            <CardTitle className='font-heading text-lg font-semibold'>
              Platform Activity Overview
            </CardTitle>
            <CardDescription>
              Donation request and funding trends will appear here as live
              records are connected.
            </CardDescription>
          </CardHeader>

          <CardContent className='pt-5'>
            <EmptyState
              icon={BarChart3}
              title='Analytics awaiting live data'
              description='Charts and graphs will automatically populate once backend donation and funding metrics are connected.'
              className='min-h-[240px]'
            />
          </CardContent>
        </Card>

        <Card className='border-border/80 bg-card shadow-none lg:col-span-5'>
          <CardHeader className='border-b border-border/60 pb-4'>
            <CardTitle className='font-heading text-lg font-semibold'>
              Administration Shortcuts
            </CardTitle>
            <CardDescription>
              Jump directly to user governance, request oversight, or profile
              settings.
            </CardDescription>
          </CardHeader>

          <CardContent className='space-y-3 pt-5'>
            <Link
              href='/dashboard/admin/all-users'
              className='flex items-center justify-between rounded-xl border border-border/80 bg-background/60 p-4 transition-colors hover:border-border hover:bg-muted/40'
            >
              <div className='flex items-center gap-3'>
                <span className='flex size-10 items-center justify-center rounded-lg bg-accent text-accent-foreground'>
                  <Users className='size-5' aria-hidden='true' />
                </span>
                <div>
                  <p className='font-heading text-sm font-semibold text-foreground'>
                    All Users ({recentUsers.length})
                  </p>
                  <p className='text-xs text-muted-foreground'>
                    View users, block/unblock accounts, and assign roles
                  </p>
                </div>
              </div>
              <ArrowRight
                className='size-4 text-muted-foreground'
                aria-hidden='true'
              />
            </Link>

            <Link
              href='/dashboard/admin/all-blood-donation-request'
              className='flex items-center justify-between rounded-xl border border-border/80 bg-background/60 p-4 transition-colors hover:border-border hover:bg-muted/40'
            >
              <div className='flex items-center gap-3'>
                <span className='flex size-10 items-center justify-center rounded-lg bg-secondary/12 text-secondary dark:text-chart-2'>
                  <Droplets className='size-5' aria-hidden='true' />
                </span>
                <div>
                  <p className='font-heading text-sm font-semibold text-foreground'>
                    All Blood Donation Requests ({recentRequests.length})
                  </p>
                  <p className='text-xs text-muted-foreground'>
                    Review, update, or manage all platform requests
                  </p>
                </div>
              </div>
              <ArrowRight
                className='size-4 text-muted-foreground'
                aria-hidden='true'
              />
            </Link>

            <Link
              href='/dashboard/admin/profile'
              className='flex items-center justify-between rounded-xl border border-border/80 bg-background/60 p-4 transition-colors hover:border-border hover:bg-muted/40'
            >
              <div className='flex items-center gap-3'>
                <span className='flex size-10 items-center justify-center rounded-lg bg-muted text-muted-foreground'>
                  <UserCircle className='size-5' aria-hidden='true' />
                </span>
                <div>
                  <p className='font-heading text-sm font-semibold text-foreground'>
                    Admin Profile
                  </p>
                  <p className='text-xs text-muted-foreground'>
                    Review your account and location information
                  </p>
                </div>
              </div>
              <ArrowRight
                className='size-4 text-muted-foreground'
                aria-hidden='true'
              />
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
