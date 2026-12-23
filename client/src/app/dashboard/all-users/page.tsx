'use client'

import { useEffect, useState } from 'react'
import {
  AlertCircle,
  Ban,
  LoaderCircle,
  MoreHorizontal,
  RefreshCw,
  ShieldCheck,
  UserCog,
  UserRound,
  Users,
} from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import RoleGuard from '@/components/auth/RoleGuard'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { cn } from '@/lib/utils'
import type { Pagination } from '@/types/api'
import type { ManagedUserItem } from '@/types/admin'
import type { AccountStatus, DashboardRole } from '@/types/user'
import { useDashboard } from '@/features/dashboards/components/dashboard-context'
import {
  AccountStatusBadge,
  EmptyState,
} from '@/features/dashboards/components/dashboard-shared'
import {
  AdminUserApiError,
  getAllUsers,
  updateUserRole,
  updateUserStatus,
} from '@/features/admin/services/admin-users'

const STATUS_FILTERS: Array<'all' | AccountStatus> = [
  'all',
  'active',
  'blocked',
]

const PAGE_SIZE_OPTIONS = [
  { value: 5, label: '5 per page' },
  { value: 10, label: '10 per page' },
  { value: 20, label: '20 per page' },
  { value: 50, label: '50 per page' },
] as const

const DEFAULT_PAGE_SIZE = 10

const ROLE_LABELS: Record<DashboardRole, string> = {
  donor: 'Donor',
  volunteer: 'Volunteer',
  admin: 'Admin',
}

const ROLE_BADGE_CLASSES: Record<DashboardRole, string> = {
  donor: 'border-primary/20 bg-primary/10 text-primary',
  volunteer:
    'border-secondary/25 bg-secondary/12 text-secondary dark:text-chart-2',
  admin:
    'border-status-pending-border bg-status-pending-bg text-status-pending-fg',
}

const ALLOWED_ROLE_CHANGES: Record<DashboardRole, DashboardRole[]> = {
  donor: ['volunteer', 'admin'],
  volunteer: ['admin'],
  admin: ['donor', 'volunteer'],
}

const ROLE_CONSEQUENCES: Record<DashboardRole, string> = {
  donor:
    'Donors can manage their own donation requests and express interest in donating.',
  volunteer:
    'Volunteers can view all donation requests and update request statuses only.',
  admin:
    'Admins can view all users, block or unblock accounts, change permitted roles, and manage all donation requests.',
}

function RoleBadge({ role }: { role: DashboardRole }) {
  return (
    <Badge
      variant='outline'
      className={cn(
        'rounded-full px-2.5 py-0.5 font-medium',
        ROLE_BADGE_CLASSES[role]
      )}
    >
      {ROLE_LABELS[role]}
    </Badge>
  )
}

function UsersTableHeader() {
  return (
    <TableHeader>
      <TableRow className='hover:bg-transparent'>
        <TableHead className='pl-0'>Avatar</TableHead>
        <TableHead>Name</TableHead>
        <TableHead>Email</TableHead>
        <TableHead>Role</TableHead>
        <TableHead>Status</TableHead>
        <TableHead className='pr-0 text-right'>Actions</TableHead>
      </TableRow>
    </TableHeader>
  )
}

function UserAvatar({
  name,
  avatar,
}: {
  name: string
  avatar?: string | null
}) {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join('')
    .toUpperCase()

  return (
    <Avatar size='sm'>
      {avatar && <AvatarImage src={avatar} alt={`${name} avatar`} />}
      <AvatarFallback>
        {initials || <UserRound className='size-3.5' aria-hidden='true' />}
      </AvatarFallback>
    </Avatar>
  )
}

function UserActions({
  user,
  isCurrentUser,
  isUpdatingThisUser,
  disabled,
  onChangeRole,
  onChangeStatus,
}: {
  user: ManagedUserItem
  isCurrentUser: boolean
  isUpdatingThisUser: boolean
  disabled: boolean
  onChangeRole: (user: ManagedUserItem) => void
  onChangeStatus: (user: ManagedUserItem) => void
}) {
  if (isCurrentUser) return null

  const allowedRoles = ALLOWED_ROLE_CHANGES[user.role]

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            type='button'
            variant='ghost'
            size='icon-sm'
            className='min-h-10 min-w-10 text-muted-foreground hover:text-foreground md:min-h-7 md:min-w-7'
            aria-label={`Open actions for ${user.name || 'Unnamed user'}`}
            disabled={disabled}
          />
        }
      >
        {isUpdatingThisUser ? (
          <LoaderCircle className='size-4 animate-spin' aria-hidden='true' />
        ) : (
          <MoreHorizontal className='size-4' aria-hidden='true' />
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end' className='w-44'>
        {allowedRoles.length > 0 && (
          <>
            <DropdownMenuItem onClick={() => onChangeRole(user)}>
              <UserCog aria-hidden='true' />
              Change Role
            </DropdownMenuItem>
            <DropdownMenuSeparator />
          </>
        )}
        <DropdownMenuItem
          variant={user.status === 'active' ? 'destructive' : 'default'}
          onClick={() => onChangeStatus(user)}
        >
          {user.status === 'active' ? (
            <Ban aria-hidden='true' />
          ) : (
            <ShieldCheck aria-hidden='true' />
          )}
          {user.status === 'active' ? 'Block User' : 'Unblock User'}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function AllUsersContent() {
  const { user: currentUser } = useDashboard()
  const [statusFilter, setStatusFilter] = useState<'all' | AccountStatus>('all')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE)
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: DEFAULT_PAGE_SIZE,
    total: 0,
    totalPages: 1,
  })
  const [users, setUsers] = useState<ManagedUserItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [updatingUserId, setUpdatingUserId] = useState<string | null>(null)
  const [statusDialogUser, setStatusDialogUser] =
    useState<ManagedUserItem | null>(null)
  const [roleDialogUser, setRoleDialogUser] =
    useState<ManagedUserItem | null>(null)
  const [selectedRole, setSelectedRole] = useState<DashboardRole | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    let isActive = true

    getAllUsers(
      {
        status: statusFilter === 'all' ? undefined : statusFilter,
        page,
        limit: pageSize,
      },
      controller.signal
    )
      .then((result) => {
        if (!isActive) return

        setUsers(result.users)
        setPagination({
          page: result.page,
          limit: result.limit,
          total: result.total,
          totalPages: result.totalPages,
        })

        if (page > result.totalPages) {
          setPage(result.totalPages)
        }
      })
      .catch((requestError: unknown) => {
        if (
          !isActive ||
          (requestError instanceof DOMException &&
            requestError.name === 'AbortError')
        ) {
          return
        }

        setError(
          requestError instanceof AdminUserApiError
            ? requestError.message
            : 'Users could not be loaded. Please try again.'
        )
      })
      .finally(() => {
        if (isActive) setIsLoading(false)
      })

    return () => {
      isActive = false
      controller.abort()
    }
  }, [statusFilter, page, pageSize, reloadKey])

  function reloadUsers() {
    setIsLoading(true)
    setError(null)
    setReloadKey((key) => key + 1)
  }

  function handleFilterChange(status: 'all' | AccountStatus) {
    if (status === statusFilter) return

    setIsLoading(true)
    setError(null)
    setStatusFilter(status)
    setPage(1)
  }

  function handlePageChange(nextPage: number) {
    setIsLoading(true)
    setError(null)
    setPage(nextPage)
  }

  function handlePageSizeChange(nextPageSize: number) {
    if (nextPageSize === pageSize) return

    setIsLoading(true)
    setError(null)
    setPageSize(nextPageSize)
    setPage(1)
  }

  async function handleStatusConfirm() {
    if (!statusDialogUser || statusDialogUser.id === currentUser?.id) return

    const nextStatus: AccountStatus =
      statusDialogUser.status === 'active' ? 'blocked' : 'active'

    setUpdatingUserId(statusDialogUser.id)

    try {
      await updateUserStatus(statusDialogUser.id, nextStatus)
      toast.success(
        nextStatus === 'blocked'
          ? `${statusDialogUser.name || 'User'} has been blocked.`
          : `${statusDialogUser.name || 'User'} has been unblocked.`
      )
      setStatusDialogUser(null)
      reloadUsers()
    } catch (requestError) {
      toast.error(
        requestError instanceof AdminUserApiError
          ? requestError.message
          : 'User status could not be updated. Please try again.'
      )
    } finally {
      setUpdatingUserId(null)
    }
  }

  async function handleRoleConfirm() {
    if (
      !roleDialogUser ||
      !selectedRole ||
      roleDialogUser.id === currentUser?.id
    ) {
      return
    }

    setUpdatingUserId(roleDialogUser.id)

    try {
      await updateUserRole(roleDialogUser.id, selectedRole)
      toast.success(
        `${roleDialogUser.name || 'User'} is now ${ROLE_LABELS[selectedRole]}.`
      )
      setRoleDialogUser(null)
      setSelectedRole(null)
      reloadUsers()
    } catch (requestError) {
      toast.error(
        requestError instanceof AdminUserApiError
          ? requestError.message
          : 'User role could not be updated. Please try again.'
      )
    } finally {
      setUpdatingUserId(null)
    }
  }

  function openRoleDialog(user: ManagedUserItem) {
    if (user.id === currentUser?.id) return

    const allowedRoles = ALLOWED_ROLE_CHANGES[user.role]
    setRoleDialogUser(user)
    setSelectedRole(allowedRoles[0] ?? null)
  }

  const isUpdating = Boolean(updatingUserId)
  const isRefreshing = isLoading && users.length > 0
  const startItem =
    pagination.total === 0 ? 0 : (pagination.page - 1) * pagination.limit + 1
  const endItem = Math.min(
    pagination.page * pagination.limit,
    pagination.total
  )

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
                onClick={() => handleFilterChange(status)}
                aria-pressed={statusFilter === status}
                className={cn(
                  'min-h-10 cursor-pointer rounded-full border px-3 py-1 text-xs font-medium capitalize transition-colors md:min-h-0',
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

        <CardContent className='pt-6' aria-busy={isLoading}>
          {isLoading && users.length === 0 ? (
            <div
              role='status'
              aria-live='polite'
              aria-label='Loading users'
            >
              <div className='space-y-3 md:hidden'>
                {[0, 1, 2].map((item) => (
                  <div
                    key={item}
                    className='space-y-3 rounded-xl border border-border/80 bg-background/60 p-4'
                  >
                    <Skeleton className='h-5 w-36' />
                    <Skeleton className='h-4 w-48 max-w-full' />
                    <div className='flex gap-2'>
                      <Skeleton className='h-6 w-20 rounded-full' />
                      <Skeleton className='h-6 w-20 rounded-full' />
                    </div>
                  </div>
                ))}
              </div>
              <div className='hidden md:block'>
              <Table>
                <UsersTableHeader />
                <TableBody>
                  {[0, 1, 2, 3].map((item) => (
                    <TableRow key={item} className='hover:bg-transparent'>
                      <TableCell className='pl-0'>
                        <Skeleton className='size-6 rounded-full' />
                      </TableCell>
                      <TableCell>
                        <Skeleton className='h-4 w-28' />
                      </TableCell>
                      <TableCell>
                        <Skeleton className='h-4 w-44' />
                      </TableCell>
                      <TableCell>
                        <Skeleton className='h-5 w-20 rounded-full' />
                      </TableCell>
                      <TableCell>
                        <Skeleton className='h-5 w-20 rounded-full' />
                      </TableCell>
                      <TableCell className='pr-0'>
                        <div className='flex justify-end'>
                          <Skeleton className='size-7 rounded-md' />
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              </div>
            </div>
          ) : error ? (
            <div
              role='alert'
              className='flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/25 px-6 py-10 text-center'
            >
              <span
                className='flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive'
                aria-hidden='true'
              >
                <AlertCircle className='size-5' strokeWidth={1.75} />
              </span>
              <h3 className='mt-4 font-heading text-base font-semibold text-foreground'>
                Could not load users
              </h3>
              <p className='mt-1.5 max-w-[44ch] text-body-sm text-muted-foreground'>
                {error}
              </p>
              <Button
                type='button'
                variant='outline'
                size='sm'
                onClick={reloadUsers}
                className='mt-5 min-h-10 gap-2 md:min-h-7'
              >
                <RefreshCw className='size-3.5' aria-hidden='true' />
                Try Again
              </Button>
            </div>
          ) : users.length === 0 ? (
            <EmptyState
              icon={Users}
              title={
                statusFilter === 'all' ? 'No users found' : 'No matching users'
              }
              description={
                statusFilter === 'all'
                  ? 'Registered users will appear here.'
                  : `No users currently match the "${statusFilter}" status filter.`
              }
            />
          ) : (
            <>
              <div
                className={cn(
                  'space-y-3 transition-opacity md:hidden',
                  isRefreshing && 'opacity-60'
                )}
              >
                {users.map((user) => {
                  const displayName = user.name || 'Unnamed user'
                  const isCurrentUser = currentUser?.id === user.id

                  return (
                    <div
                      key={user.id}
                      className='rounded-xl border border-border/80 bg-background/60 p-4'
                    >
                      <div className='flex items-start justify-between gap-3'>
                        <div className='flex min-w-0 items-center gap-3'>
                          <UserAvatar name={displayName} avatar={user.avatar} />
                          <div className='min-w-0'>
                            <p className='truncate font-heading text-sm font-semibold text-foreground'>
                              {displayName}
                            </p>
                            <p className='mt-1 break-all text-xs text-muted-foreground'>
                              {user.email || '—'}
                            </p>
                          </div>
                        </div>
                        <UserActions
                          user={user}
                          isCurrentUser={isCurrentUser}
                          isUpdatingThisUser={updatingUserId === user.id}
                          disabled={isLoading || isUpdating}
                          onChangeRole={openRoleDialog}
                          onChangeStatus={setStatusDialogUser}
                        />
                      </div>
                      <div className='mt-4 flex flex-wrap items-center gap-2 border-t border-border/60 pt-3'>
                        <RoleBadge role={user.role} />
                        <AccountStatusBadge status={user.status} />
                      </div>
                    </div>
                  )
                })}
              </div>
              <div
                className={cn(
                  'hidden overflow-x-auto transition-opacity md:block',
                  isRefreshing && 'opacity-60'
                )}
              >
              <Table>
                <UsersTableHeader />
                <TableBody>
                  {users.map((user) => {
                    const isUpdatingThisUser = updatingUserId === user.id
                    const displayName = user.name || 'Unnamed user'
                    const isCurrentUser = currentUser?.id === user.id

                    return (
                      <TableRow key={user.id}>
                        <TableCell className='pl-0 align-top'>
                          <UserAvatar
                            name={displayName}
                            avatar={user.avatar}
                          />
                        </TableCell>

                        <TableCell className='align-top'>
                          <span className='font-heading text-sm font-semibold text-foreground'>
                            {displayName}
                          </span>
                        </TableCell>

                        <TableCell className='align-top'>
                          <span className='text-xs text-muted-foreground'>
                            {user.email || '—'}
                          </span>
                        </TableCell>

                        <TableCell className='align-top'>
                          <RoleBadge role={user.role} />
                        </TableCell>

                        <TableCell className='align-top'>
                          <AccountStatusBadge status={user.status} />
                        </TableCell>

                        <TableCell className='pr-0 align-top'>
                          <div className='flex justify-end'>
                            <UserActions
                              user={user}
                              isCurrentUser={isCurrentUser}
                              isUpdatingThisUser={isUpdatingThisUser}
                              disabled={isLoading || isUpdating}
                              onChangeRole={openRoleDialog}
                              onChangeStatus={setStatusDialogUser}
                            />
                          </div>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>

            {pagination.total > 0 && (
              <div className='mt-5 flex flex-col gap-3 border-t border-border/60 pt-4 sm:flex-row sm:items-center sm:justify-between'>
                <p className='text-xs text-muted-foreground tabular-nums'>
                  Showing {startItem}-{endItem} of {pagination.total}{' '}
                  {pagination.total === 1 ? 'user' : 'users'}
                </p>

                <div className='flex flex-wrap items-center gap-2'>
                  <Select
                    items={PAGE_SIZE_OPTIONS}
                    value={pageSize}
                    onValueChange={(value) => {
                      if (typeof value === 'number') {
                        handlePageSizeChange(value)
                      }
                    }}
                    disabled={isLoading}
                  >
                    <SelectTrigger size='sm' aria-label='Users per page'>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {PAGE_SIZE_OPTIONS.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <div className='flex items-center gap-2'>
                    <Button
                      type='button'
                      variant='outline'
                      size='sm'
                      className='min-h-10 md:min-h-7'
                      disabled={page <= 1 || isLoading}
                      onClick={() => handlePageChange(page - 1)}
                    >
                      Previous
                    </Button>
                    <span className='min-w-20 text-center text-xs font-medium text-muted-foreground tabular-nums'>
                      Page {pagination.page} of {pagination.totalPages}
                    </span>
                    <Button
                      type='button'
                      variant='outline'
                      size='sm'
                      className='min-h-10 md:min-h-7'
                      disabled={page >= pagination.totalPages || isLoading}
                      onClick={() => handlePageChange(page + 1)}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              </div>
            )}
            </>
          )}
        </CardContent>
      </Card>

      <Dialog
        open={Boolean(statusDialogUser)}
        onOpenChange={(open) => {
          if (!open && !isUpdating) setStatusDialogUser(null)
        }}
      >
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle className='font-heading text-base font-semibold'>
              {statusDialogUser?.status === 'active'
                ? 'Block User'
                : 'Unblock User'}
            </DialogTitle>
            <DialogDescription>
              {statusDialogUser?.status === 'active'
                ? `Block ${statusDialogUser?.name || 'this user'}? Their account status will change to blocked and protected operations will deny access.`
                : `Unblock ${statusDialogUser?.name || 'this user'}? Their account status will change back to active.`}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type='button'
              variant='outline'
              disabled={isUpdating}
              onClick={() => setStatusDialogUser(null)}
            >
              Cancel
            </Button>
            <Button
              type='button'
              variant={
                statusDialogUser?.status === 'active'
                  ? 'destructive'
                  : 'default'
              }
              disabled={isUpdating}
              aria-busy={isUpdating}
              onClick={handleStatusConfirm}
            >
              {isUpdating ? (
                <>
                  <LoaderCircle
                    className='size-3.5 animate-spin'
                    aria-hidden='true'
                  />
                  Updating...
                </>
              ) : statusDialogUser?.status === 'active' ? (
                'Block User'
              ) : (
                'Unblock User'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(roleDialogUser)}
        onOpenChange={(open) => {
          if (!open && !isUpdating) {
            setRoleDialogUser(null)
            setSelectedRole(null)
          }
        }}
      >
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle className='font-heading text-base font-semibold'>
              Change Role
            </DialogTitle>
            <DialogDescription>
              Select the new role for{' '}
              {roleDialogUser?.name || 'this user'}. The backend applies the
              documented role-change permissions.
            </DialogDescription>
          </DialogHeader>

          {roleDialogUser && (
            <div className='space-y-2'>
              <p className='text-xs text-muted-foreground'>
                Current role: {ROLE_LABELS[roleDialogUser.role]}
              </p>
              <div className='space-y-2'>
                {ALLOWED_ROLE_CHANGES[roleDialogUser.role].map((role) => (
                  <button
                    key={role}
                    type='button'
                    aria-pressed={selectedRole === role}
                    disabled={isUpdating}
                    onClick={() => setSelectedRole(role)}
                    className={cn(
                      'flex w-full cursor-pointer items-center justify-between rounded-lg border px-3 py-2.5 text-left text-sm font-medium transition-colors disabled:cursor-not-allowed',
                      selectedRole === role
                        ? 'border-primary bg-accent text-accent-foreground'
                        : 'border-border bg-background text-foreground hover:bg-muted/50'
                    )}
                  >
                    <span>{ROLE_LABELS[role]}</span>
                    <RoleBadge role={role} />
                  </button>
                ))}
              </div>
              {selectedRole && (
                <p className='rounded-lg border border-border/80 bg-muted/30 p-3 text-xs text-muted-foreground'>
                  {ROLE_CONSEQUENCES[selectedRole]}
                </p>
              )}
            </div>
          )}

          <DialogFooter>
            <Button
              type='button'
              variant='outline'
              disabled={isUpdating}
              onClick={() => {
                setRoleDialogUser(null)
                setSelectedRole(null)
              }}
            >
              Cancel
            </Button>
            <Button
              type='button'
              disabled={isUpdating || !selectedRole}
              aria-busy={isUpdating}
              onClick={handleRoleConfirm}
            >
              {isUpdating ? (
                <>
                  <LoaderCircle
                    className='size-3.5 animate-spin'
                    aria-hidden='true'
                  />
                  Updating...
                </>
              ) : (
                'Confirm Role Change'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default function AllUsersPage() {
  return (
    <RoleGuard allowedRoles={['admin']} requireActiveRoles={['admin']}>
      <AllUsersContent />
    </RoleGuard>
  )
}
