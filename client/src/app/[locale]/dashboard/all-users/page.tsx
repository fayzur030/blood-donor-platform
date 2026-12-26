'use client'

import { type FormEvent, useEffect, useMemo, useState } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import {
  AlertCircle,
  Ban,
  Eye,
  LoaderCircle,
  MoreHorizontal,
  RefreshCw,
  Search,
  ShieldCheck,
  UserCog,
  UserRound,
  Users,
} from 'lucide-react'
import { toast } from 'sonner'

import { Link } from '@/i18n/navigation'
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
import { Input } from '@/components/ui/input'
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
import { formatNumber } from '@/i18n/format'
import { resolveAppLocale } from '@/i18n/locales'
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

const PAGE_SIZE_VALUES = [5, 10, 20, 50] as const

const DEFAULT_PAGE_SIZE = 10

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

function RoleBadge({ role }: { role: DashboardRole }) {
  const tRoles = useTranslations('Dashboard.roles')

  return (
    <Badge
      variant='outline'
      className={cn(
        'rounded-full px-2.5 py-0.5 font-medium',
        ROLE_BADGE_CLASSES[role]
      )}
    >
      {tRoles(role)}
    </Badge>
  )
}

function UsersTableHeader() {
  const t = useTranslations('AllUsers')

  return (
    <TableHeader>
      <TableRow className='hover:bg-transparent'>
        <TableHead className='pl-0'>{t('colAvatar')}</TableHead>
        <TableHead>{t('colName')}</TableHead>
        <TableHead>{t('colEmail')}</TableHead>
        <TableHead>{t('colRole')}</TableHead>
        <TableHead>{t('colStatus')}</TableHead>
        <TableHead className='pr-0 text-right'>{t('colActions')}</TableHead>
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
  const t = useTranslations('AllUsers')
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join('')
    .toUpperCase()

  return (
    <Avatar size='sm'>
      {avatar && <AvatarImage src={avatar} alt={t('avatarAlt', { name })} />}
      <AvatarFallback>
        {initials || <UserRound className='size-3.5' aria-hidden='true' />}
      </AvatarFallback>
    </Avatar>
  )
}

function DonorProfileLink({
  user,
  name,
}: {
  user: ManagedUserItem
  name: string
}) {
  const t = useTranslations('AllUsers')

  if (user.role !== 'donor' || !user.profileId) return null

  return (
    <Link
      href={`/donors/${encodeURIComponent(user.profileId)}`}
      aria-label={t('viewDonorProfileAria', { name })}
      className='inline-flex items-center gap-1 text-xs font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2'
    >
      <Eye className='size-3.5' aria-hidden='true' />
      {t('viewDonorProfile')}
    </Link>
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
  const t = useTranslations('AllUsers')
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
            aria-label={t('openActionsAria', {
              name: user.name || t('unnamedUser'),
            })}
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
              {t('changeRole')}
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
          {user.status === 'active' ? t('blockUser') : t('unblockUser')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function AllUsersContent() {
  const t = useTranslations('AllUsers')
  const tCommon = useTranslations('Dashboard.common')
  const tRoles = useTranslations('Dashboard.roles')
  const tUserStatus = useTranslations('Status.user')
  const tActions = useTranslations('Common.actions')
  const locale = resolveAppLocale(useLocale())
  const pageSizeOptions = useMemo(
    () =>
      PAGE_SIZE_VALUES.map((value) => ({
        value,
        label: tCommon('perPage', { count: formatNumber(value, locale) }),
      })),
    [tCommon, locale]
  )
  const { user: currentUser } = useDashboard()
  const [statusFilter, setStatusFilter] = useState<'all' | AccountStatus>('all')
  const [searchInput, setSearchInput] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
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
        ...(searchQuery ? { search: searchQuery } : {}),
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
            : t('errorFallback')
        )
      })
      .finally(() => {
        if (isActive) setIsLoading(false)
      })

    return () => {
      isActive = false
      controller.abort()
    }
  }, [statusFilter, searchQuery, page, pageSize, reloadKey, t])

  function reloadUsers() {
    setIsLoading(true)
    setError(null)
    setReloadKey((key) => key + 1)
  }

  function updateSearch(nextSearch: string) {
    const normalizedSearch = nextSearch.trim()

    if (normalizedSearch === searchQuery) return

    setIsLoading(true)
    setError(null)
    setSearchQuery(normalizedSearch)
    setPage(1)
  }

  function handleSearchChange(value: string) {
    setSearchInput(value)
    updateSearch(value)
  }

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const normalizedSearch = searchInput.trim()
    setSearchInput(normalizedSearch)
    updateSearch(normalizedSearch)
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
          ? t('blockSuccess', { name: statusDialogUser.name || t('userFallback') })
          : t('unblockSuccess', { name: statusDialogUser.name || t('userFallback') })
      )
      setStatusDialogUser(null)
      reloadUsers()
    } catch (requestError) {
      toast.error(
        requestError instanceof AdminUserApiError
          ? requestError.message
          : t('statusError')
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
        t('roleSuccess', {
          name: roleDialogUser.name || t('userFallback'),
          role: tRoles(selectedRole),
        })
      )
      setRoleDialogUser(null)
      setSelectedRole(null)
      reloadUsers()
    } catch (requestError) {
      toast.error(
        requestError instanceof AdminUserApiError
          ? requestError.message
          : t('roleError')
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
          {t('title')}
        </h1>
        <p className='mt-1 text-body-sm text-muted-foreground'>
          {t('description')}
        </p>
      </div>

      <Card className='border-border/80 bg-card shadow-none'>
        <CardHeader className='flex flex-col justify-between gap-4 border-b border-border/60 pb-4 sm:flex-row sm:items-center'>
          <div>
            <CardTitle className='font-heading text-lg font-semibold'>
              {t('directoryTitle')}
            </CardTitle>
            <CardDescription>
              {t('directoryDescription')}
            </CardDescription>
          </div>

          <div className='flex flex-wrap items-center gap-2'>
            <form
              role='search'
              onSubmit={handleSearchSubmit}
              className='flex w-full items-center gap-1.5 sm:w-auto'
            >
              <div className='relative min-w-0 flex-1 sm:flex-none'>
                <Search
                  className='pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground'
                  aria-hidden='true'
                />
                <Input
                  type='search'
                  value={searchInput}
                  onChange={(event) => handleSearchChange(event.target.value)}
                  placeholder={t('searchPlaceholder')}
                  aria-label={t('searchAria')}
                  maxLength={100}
                  autoComplete='off'
                  className='h-10 w-full min-w-0 pl-8 text-xs sm:w-56 md:h-8'
                />
              </div>
              <Button
                type='submit'
                variant='outline'
                size='sm'
                className='min-h-10 md:min-h-7'
              >
                {t('searchAction')}
              </Button>
            </form>

            <div className='flex flex-wrap items-center gap-1.5'>
              {STATUS_FILTERS.map((status) => (
                <button
                  key={status}
                  type='button'
                  onClick={() => handleFilterChange(status)}
                  aria-pressed={statusFilter === status}
                  className={cn(
                    'min-h-10 cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition-colors md:min-h-0',
                    statusFilter === status
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground'
                  )}
                >
                  {status === 'all' ? tCommon('all') : tUserStatus(status)}
                </button>
              ))}
            </div>
          </div>
        </CardHeader>

        <CardContent className='pt-6' aria-busy={isLoading}>
          {isLoading && users.length === 0 ? (
            <div
              role='status'
              aria-live='polite'
              aria-label={t('loadingAria')}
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
                {t('errorTitle')}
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
                {tCommon('tryAgain')}
              </Button>
            </div>
          ) : users.length === 0 ? (
            <EmptyState
              icon={Users}
              title={
                statusFilter === 'all' && !searchQuery
                  ? t('emptyAllTitle')
                  : searchQuery
                    ? t('emptySearchTitle')
                    : t('emptyFilteredTitle')
              }
              description={
                searchQuery
                  ? t('emptySearchDescription', { query: searchQuery })
                  : statusFilter === 'all'
                    ? t('emptyAllDescription')
                    : t('emptyFilteredDescription', {
                        status: tUserStatus(statusFilter),
                      })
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
                  const displayName = user.name || t('unnamedUser')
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
                            {user.role === 'donor' && user.profileId && (
                              <div className='mt-1.5'>
                                <DonorProfileLink
                                  user={user}
                                  name={displayName}
                                />
                              </div>
                            )}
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
                    const displayName = user.name || t('unnamedUser')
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
                          <div className='flex flex-col items-start'>
                            <span className='font-heading text-sm font-semibold text-foreground'>
                              {displayName}
                            </span>
                            <DonorProfileLink
                              user={user}
                              name={displayName}
                            />
                          </div>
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
                  {t(pagination.total === 1 ? 'showingOne' : 'showingOther', {
                    start: formatNumber(startItem, locale),
                    end: formatNumber(endItem, locale),
                    total: formatNumber(pagination.total, locale),
                  })}
                </p>

                <div className='flex flex-wrap items-center gap-2'>
                  <Select
                    items={pageSizeOptions}
                    value={pageSize}
                    onValueChange={(value) => {
                      if (typeof value === 'number') {
                        handlePageSizeChange(value)
                      }
                    }}
                    disabled={isLoading}
                  >
                    <SelectTrigger size='sm' aria-label={t('perPageAria')}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {pageSizeOptions.map((option) => (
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
                      {tCommon('previous')}
                    </Button>
                    <span className='min-w-20 text-center text-xs font-medium text-muted-foreground tabular-nums'>
                      {tCommon('pageOf', {
                        page: formatNumber(pagination.page, locale),
                        totalPages: formatNumber(pagination.totalPages, locale),
                      })}
                    </span>
                    <Button
                      type='button'
                      variant='outline'
                      size='sm'
                      className='min-h-10 md:min-h-7'
                      disabled={page >= pagination.totalPages || isLoading}
                      onClick={() => handlePageChange(page + 1)}
                    >
                      {tCommon('next')}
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
                ? t('blockUser')
                : t('unblockUser')}
            </DialogTitle>
            <DialogDescription>
              {statusDialogUser?.status === 'active'
                ? t('statusDialogBlockDescription', {
                    name: statusDialogUser?.name || t('thisUser'),
                  })
                : t('statusDialogUnblockDescription', {
                    name: statusDialogUser?.name || t('thisUser'),
                  })}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type='button'
              variant='outline'
              disabled={isUpdating}
              onClick={() => setStatusDialogUser(null)}
            >
              {tActions('cancel')}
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
                  {t('updating')}
                </>
              ) : statusDialogUser?.status === 'active' ? (
                t('blockUser')
              ) : (
                t('unblockUser')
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
              {t('roleDialogTitle')}
            </DialogTitle>
            <DialogDescription>
              {t('roleDialogDescription', {
                name: roleDialogUser?.name || t('thisUser'),
              })}
            </DialogDescription>
          </DialogHeader>

          {roleDialogUser && (
            <div className='space-y-2'>
              <p className='text-xs text-muted-foreground'>
                {t('currentRole', { role: tRoles(roleDialogUser.role) })}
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
                    <span>{tRoles(role)}</span>
                    <RoleBadge role={role} />
                  </button>
                ))}
              </div>
              {selectedRole && (
                <p className='rounded-lg border border-border/80 bg-muted/30 p-3 text-xs text-muted-foreground'>
                  {t(`roleConsequences.${selectedRole}`)}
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
              {tActions('cancel')}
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
                  {t('updating')}
                </>
              ) : (
                t('confirmRoleChange')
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
    <RoleGuard allowedRoles={['admin']}>
      <AllUsersContent />
    </RoleGuard>
  )
}
