import {
  ClipboardList,
  Droplets,
  Flag,
  History,
  LayoutDashboard,
  PlusCircle,
  Siren,
  UserCircle,
  Users,
  Wallet,
} from 'lucide-react'
import type { DashboardRole } from '@/types/user'
import type { DashboardNavItem } from './types'

export const DASHBOARD_NAV_BY_ROLE: Record<DashboardRole, DashboardNavItem[]> =
  {
    donor: [
      {
        id: 'dashboard-home',
        label: 'Dashboard Home',
        href: '/dashboard',
        icon: LayoutDashboard,
      },
      {
        id: 'emergency-requests',
        label: 'Emergency Requests',
        href: '/emergency-requests',
        icon: Siren,
      },
      {
        id: 'my-donation-requests',
        label: 'My Donation Requests',
        href: '/dashboard/my-donation-requests',
        icon: ClipboardList,
      },
      {
        id: 'create-donation-request',
        label: 'Create Normal Request',
        href: '/dashboard/create-donation-request',
        icon: PlusCircle,
      },
      {
        id: 'create-emergency-request',
        label: 'Create Emergency Request',
        href: '/dashboard/create-emergency-request',
        icon: Siren,
      },
      {
        id: 'funding',
        label: 'Funding',
        href: '/dashboard/funding',
        icon: Wallet,
      },
      {
        id: 'profile',
        label: 'Profile',
        href: '/dashboard/profile',
        icon: UserCircle,
      },
    ],
    volunteer: [
      {
        id: 'dashboard-home',
        label: 'Dashboard Home',
        href: '/dashboard',
        icon: LayoutDashboard,
      },
      {
        id: 'emergency-requests',
        label: 'Emergency Requests',
        href: '/emergency-requests',
        icon: Siren,
      },

      {
        id: 'all-blood-donation-request',
        label: 'All Blood Donation Requests',
        href: '/dashboard/all-blood-donation-request',
        icon: Droplets,
      },
      {
        id: 'funding',
        label: 'Funding',
        href: '/dashboard/funding',
        icon: Wallet,
      },
      {
        id: 'profile',
        label: 'Profile',
        href: '/dashboard/profile',
        icon: UserCircle,
      },
    ],
    admin: [
      {
        id: 'dashboard-home',
        label: 'Dashboard Home',
        href: '/dashboard',
        icon: LayoutDashboard,
      },
      {
        id: 'emergency-requests',
        label: 'Emergency Requests',
        href: '/emergency-requests',
        icon: Siren,
      },
      {
        id: 'all-users',
        label: 'All Users',
        href: '/dashboard/all-users',
        icon: Users,
      },
      {
        id: 'reports',
        label: 'Reports',
        href: '/dashboard/reports',
        icon: Flag,
      },
      {
        id: 'all-blood-donation-request',
        label: 'All Blood Donation Requests',
        href: '/dashboard/all-blood-donation-request',
        icon: Droplets,
      },
      {
        id: 'funding',
        label: 'Funding',
        href: '/dashboard/funding',
        icon: Wallet,
      },
      {
        id: 'funding-history',
        label: 'Funding History',
        href: '/dashboard/funding-history',
        icon: History,
      },
      {
        id: 'profile',
        label: 'Profile',
        href: '/dashboard/profile',
        icon: UserCircle,
      },
    ],
  }

export const ROLE_META: Record<
  DashboardRole,
  {
    label: string
    welcomeSubtitle: string
    badgeClassName: string
    railAccentClassName: string
  }
> = {
  donor: {
    label: 'Donor',
    welcomeSubtitle:
      "Here's what's happening with your blood donation activities today.",
    badgeClassName: 'border-primary/20 bg-accent text-accent-foreground',
    railAccentClassName: 'bg-primary',
  },
  volunteer: {
    label: 'Volunteer',
    welcomeSubtitle:
      'Coordinate active blood donation requests and track platform funding.',
    badgeClassName:
      'border-secondary/25 bg-secondary/10 text-secondary dark:text-chart-2',
    railAccentClassName: 'bg-secondary',
  },
  admin: {
    label: 'Admin',
    welcomeSubtitle:
      'Monitor platform users, total funding, and all blood donation requests.',
    badgeClassName:
      'border-status-pending-border bg-status-pending-bg text-status-pending-fg',
    railAccentClassName: 'bg-primary',
  },
}

export const BREADCRUMB_LABELS: Record<string, string> = {
  '/dashboard': 'Dashboard Home',
  '/dashboard/profile': 'Profile',
  '/dashboard/my-donation-requests': 'My Donation Requests',
  '/dashboard/create-donation-request': 'Create Donation Request',
  '/dashboard/all-blood-donation-request': 'All Blood Donation Requests',
  '/dashboard/all-users': 'All Users',
  '/dashboard/funding': 'Funding',
  '/dashboard/funding-history': 'Funding History',
}
