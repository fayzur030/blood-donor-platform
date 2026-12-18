'use client'

import Link from 'next/link'
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Clock,
  Droplet,
  MapPin,
  PlusCircle,
  RefreshCw,
  UserCircle,
} from 'lucide-react'

import { Button, buttonVariants } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { cn } from '@/lib/utils'
import type {
  DashboardProfile,
  DashboardUser,
  DonationRequestItem,
} from '../../types'
import { useDashboard } from '../dashboard-context'
import {
  AccountStatusBadge,
  EmptyState,
  RequestStatusBadge,
  StatCard,
} from '../dashboard-shared'
import { DashboardWelcome } from '../dashboard-welcome'

interface DonorDashboardHomeProps {
  requests?: DonationRequestItem[]
}

export function DonorDashboardHome({
  requests = [],
}: DonorDashboardHomeProps) {
  const { user, profile } = useDashboard()

  const latestThree = requests.slice(0, 3)
  const pendingCount = requests.filter((r) => r.status === 'Pending').length
  const inProgressCount = requests.filter(
    (r) => r.status === 'In Progress'
  ).length
  const doneCount = requests.filter((r) => r.status === 'Done').length

  return (
    <div className='space-y-6'>
      <DashboardWelcome
        userName={user?.name ?? 'Donor'}
        role='donor'
        profile={profile}
        action={
          <Link
            href='/dashboard/donor/create-donation-request'
            className={cn(
              buttonVariants({ variant: 'default', size: 'lg' }),
              'h-11 gap-2 rounded-lg px-5 font-medium'
            )}
          >
            <PlusCircle className='size-4' aria-hidden='true' />
            Create Donation Request
          </Link>
        }
      />

      {/* Donor Statistics Row */}
      <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4'>
        <StatCard
          title='My Requests'
          value={requests.length}
          description='Total blood requests created'
          icon={ClipboardList}
          tone='primary'
        />
        <StatCard
          title='Pending'
          value={pendingCount}
          description='Awaiting donor match'
          icon={Clock}
          tone='amber'
        />
        <StatCard
          title='In Progress'
          value={inProgressCount}
          description='Donor confirmed & active'
          icon={RefreshCw}
          tone='secondary'
        />
        <StatCard
          title='Completed'
          value={doneCount}
          description='Successfully fulfilled'
          icon={CheckCircle2}
          tone='neutral'
        />
      </div>

      {/* Main Content: Latest 3 Requests + Donor Profile Summary */}
      <div className='grid grid-cols-1 gap-6 lg:grid-cols-12'>
        <Card className='border-border/80 bg-card shadow-none lg:col-span-8'>
          <CardHeader className='flex flex-row items-center justify-between gap-4 border-b border-border/60 pb-4'>
            <div>
              <CardTitle className='font-heading text-lg font-semibold'>
                Latest Donation Requests
              </CardTitle>
              <CardDescription>
                Your three most recent blood donation requests.
              </CardDescription>
            </div>
            <Link
              href='/dashboard/donor/my-donation-requests'
              className={cn(
                buttonVariants({ variant: 'ghost', size: 'sm' }),
                'gap-1.5 text-primary hover:text-primary'
              )}
            >
              <span>View all</span>
              <ArrowRight className='size-3.5' aria-hidden='true' />
            </Link>
          </CardHeader>

          <CardContent className='pt-5'>
            {latestThree.length === 0 ? (
              <EmptyState
                icon={Droplet}
                title='No donation requests yet'
                description='When you create a blood donation request, your latest three requests and their live statuses will appear here.'
                action={
                  <Link
                    href='/dashboard/donor/create-donation-request'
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
            ) : (
              <div className='space-y-3'>
                {latestThree.map((req) => (
                  <div
                    key={req.id}
                    className='flex flex-col justify-between gap-4 rounded-xl border border-border/80 bg-background/60 p-4 sm:flex-row sm:items-center'
                  >
                    <div className='min-w-0 space-y-1.5'>
                      <div className='flex flex-wrap items-center gap-2'>
                        <span className='inline-flex items-center rounded-md bg-primary/10 px-2 py-0.5 font-heading text-xs font-bold text-primary'>
                          {req.bloodGroup}
                        </span>
                        <span className='truncate font-heading text-base font-semibold text-foreground'>
                          {req.recipientName}
                        </span>
                        <RequestStatusBadge status={req.status} />
                      </div>

                      <div className='flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground'>
                        <span className='inline-flex items-center gap-1'>
                          <MapPin className='size-3.5' aria-hidden='true' />
                          {req.hospitalName} • {req.upazila}, {req.district}
                        </span>
                        <span className='inline-flex items-center gap-1 tabular-nums'>
                          <Calendar className='size-3.5' aria-hidden='true' />
                          {req.donationDate} at {req.donationTime}
                        </span>
                      </div>
                    </div>

                    {req.status === 'In Progress' && (
                      <div className='flex shrink-0 items-center gap-2'>
                        <Button size='sm' variant='default'>
                          Done
                        </Button>
                        <Button size='sm' variant='outline'>
                          Cancel
                        </Button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <DonorProfileCard user={user} profile={profile} />
      </div>
    </div>
  )
}

function DonorProfileCard({
  user,
  profile,
}: {
  user: DashboardUser | null
  profile: DashboardProfile
}) {
  const location = [profile.upazila, profile.district]
    .filter(Boolean)
    .join(', ')

  return (
    <Card className='border-border/80 bg-card shadow-none lg:col-span-4'>
      <CardHeader className='border-b border-border/60 pb-4'>
        <CardTitle className='font-heading text-lg font-semibold'>
          Donor Profile
        </CardTitle>
        <CardDescription>
          Your registered blood group and location details.
        </CardDescription>
      </CardHeader>

      <CardContent className='flex flex-col justify-between gap-5 pt-5'>
        <dl className='space-y-3.5 text-sm'>
          <div className='flex items-center justify-between gap-2'>
            <dt className='text-muted-foreground'>Name</dt>
            <dd className='truncate font-medium text-foreground'>
              {user?.name ?? 'Not signed in'}
            </dd>
          </div>
          <div className='flex items-center justify-between gap-2'>
            <dt className='text-muted-foreground'>Blood Group</dt>
            <dd className='font-heading font-semibold text-primary'>
              {profile.bloodGroup ?? 'Not set'}
            </dd>
          </div>
          <div className='flex items-center justify-between gap-2'>
            <dt className='text-muted-foreground'>Location</dt>
            <dd className='truncate font-medium text-foreground'>
              {location || 'Not set'}
            </dd>
          </div>
          <div className='flex items-center justify-between gap-2'>
            <dt className='text-muted-foreground'>Account Status</dt>
            <dd>
              <AccountStatusBadge status={profile.status} />
            </dd>
          </div>
        </dl>

        <div className='flex flex-col gap-2 pt-2'>
          <Link
            href='/dashboard/donor/profile'
            className={cn(
              buttonVariants({ variant: 'outline', size: 'default' }),
              'w-full justify-center gap-2'
            )}
          >
            <UserCircle className='size-4' aria-hidden='true' />
            Manage Profile
          </Link>
        </div>
      </CardContent>
    </Card>
  )
}
