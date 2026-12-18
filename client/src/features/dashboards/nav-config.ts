import {
  ClipboardList,
  Droplets,
  LayoutDashboard,
  PlusCircle,
  UserCircle,
  Users,
} from 'lucide-react'
import type { DashboardNavItem, DashboardRole } from './types'

export const DASHBOARD_NAV_BY_ROLE: Record<DashboardRole, DashboardNavItem[]> =
  {
    donor: [
      {
        id: 'dashboard-home',
        label: 'Dashboard Home',
        href: '/dashboard/donor',
        icon: LayoutDashboard,
      },
      {
        id: 'profile',
        label: 'Profile',
        href: '/dashboard/donor/profile',
        icon: UserCircle,
      },
      {
        id: 'my-donation-requests',
        label: 'My Donation Requests',
        href: '/dashboard/donor/my-donation-requests',
        icon: ClipboardList,
      },
      {
        id: 'create-donation-request',
        label: 'Create Donation Request',
        href: '/dashboard/donor/create-donation-request',
        icon: PlusCircle,
      },
    ],
    volunteer: [
      {
        id: 'dashboard-home',
        label: 'Dashboard Home',
        href: '/dashboard/volunteer',
        icon: LayoutDashboard,
      },
      {
        id: 'profile',
        label: 'Profile',
        href: '/dashboard/volunteer/profile',
        icon: UserCircle,
      },
      {
        id: 'all-blood-donation-request',
        label: 'All Blood Donation Requests',
        href: '/dashboard/volunteer/all-blood-donation-request',
        icon: Droplets,
      },
    ],
    admin: [
      {
        id: 'dashboard-home',
        label: 'Dashboard Home',
        href: '/dashboard/admin',
        icon: LayoutDashboard,
      },
      {
        id: 'profile',
        label: 'Profile',
        href: '/dashboard/admin/profile',
        icon: UserCircle,
      },
      {
        id: 'all-users',
        label: 'All Users',
        href: '/dashboard/admin/all-users',
        icon: Users,
      },
      {
        id: 'all-blood-donation-request',
        label: 'All Blood Donation Requests',
        href: '/dashboard/admin/all-blood-donation-request',
        icon: Droplets,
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
    badgeClassName:
      'border-primary/20 bg-accent text-accent-foreground',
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
  '/dashboard/donor': 'Dashboard Home',
  '/dashboard/volunteer': 'Dashboard Home',
  '/dashboard/admin': 'Dashboard Home',
  '/dashboard/donor/profile': 'Profile',
  '/dashboard/volunteer/profile': 'Profile',
  '/dashboard/admin/profile': 'Profile',
  '/dashboard/donor/my-donation-requests': 'My Donation Requests',
  '/dashboard/donor/create-donation-request': 'Create Donation Request',
  '/dashboard/volunteer/all-blood-donation-request': 'All Blood Donation Requests',
  '/dashboard/admin/all-blood-donation-request': 'All Blood Donation Requests',
  '/dashboard/admin/all-users': 'All Users',
}
