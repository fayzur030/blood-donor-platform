'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { Bell, CheckCheck, RefreshCw } from 'lucide-react'

import { useRouter } from '@/i18n/navigation'

import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  getNotifications,
  getUnreadNotificationCount,
  markAllNotificationsAsRead,
  markNotificationAsRead,
  NotificationApiError,
} from '@/features/dashboards/services/notifications'
import { formatDateTime } from '@/i18n/format'
import type { AppLocale } from '@/i18n/routing'
import type { NotificationRecord } from '@/types/notification'

const UNREAD_POLL_INTERVAL_MS = 30_000

function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === 'AbortError'
}

function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof NotificationApiError ? error.message : fallback
}

function getNotificationHref(notification: NotificationRecord): string | null {
  if (!notification.relatedDonationId) return null

  const donationId = encodeURIComponent(notification.relatedDonationId)

  switch (notification.type) {
    case 'normal_response':
      return `/donation-requests/${donationId}`
    case 'emergency_accepted':
    case 'emergency_rejected':
    case 'response_confirmed':
      return `/emergency-requests/${donationId}`
    default:
      return null
  }
}

export function NotificationBell() {
  const locale = useLocale() as AppLocale
  const t = useTranslations('Dashboard.shell')
  const router = useRouter()
  const [isOpen, setIsOpen] = useState(false)
  const [unreadCount, setUnreadCount] = useState(0)
  const [notifications, setNotifications] = useState<NotificationRecord[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [isMarkingAll, setIsMarkingAll] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const unreadRequestRef = useRef<AbortController | null>(null)

  const refreshUnreadCount = useCallback(() => {
    if (unreadRequestRef.current) return

    const controller = new AbortController()
    unreadRequestRef.current = controller

    void getUnreadNotificationCount(controller.signal)
      .then((count) => {
        if (!controller.signal.aborted) setUnreadCount(count)
      })
      .catch((requestError: unknown) => {
        if (controller.signal.aborted || isAbortError(requestError)) return
        setError(getErrorMessage(requestError, t('notificationError')))
      })
      .finally(() => {
        if (unreadRequestRef.current === controller) {
          unreadRequestRef.current = null
        }
      })
  }, [t])

  useEffect(() => {
    refreshUnreadCount()

    const intervalId = window.setInterval(
      refreshUnreadCount,
      UNREAD_POLL_INTERVAL_MS,
    )

    const handleFocus = () => {
      refreshUnreadCount()
    }

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        refreshUnreadCount()
      }
    }

    window.addEventListener('focus', handleFocus)
    document.addEventListener('visibilitychange', handleVisibilityChange)

    return () => {
      window.clearInterval(intervalId)
      window.removeEventListener('focus', handleFocus)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      unreadRequestRef.current?.abort()
      unreadRequestRef.current = null
    }
  }, [refreshUnreadCount, reloadKey])

  useEffect(() => {
    if (!isOpen) return

    refreshUnreadCount()

    const controller = new AbortController()
    let isActive = true

    getNotifications({ page: 1, limit: 10 }, controller.signal)
      .then((result) => {
        if (isActive) setNotifications(result.notifications)
      })
      .catch((requestError: unknown) => {
        if (!isActive || isAbortError(requestError)) return
        setError(getErrorMessage(requestError, t('notificationError')))
      })
      .finally(() => {
        if (isActive) setIsLoading(false)
      })

    return () => {
      isActive = false
      controller.abort()
    }
  }, [isOpen, refreshUnreadCount, reloadKey, t])

  async function handleMarkAsRead(notification: NotificationRecord) {
    if (notification.isRead) return

    try {
      await markNotificationAsRead(notification.id)
      setNotifications((current) =>
        current.map((item) =>
          item.id === notification.id ? { ...item, isRead: true } : item,
        ),
      )
      setUnreadCount((current) => Math.max(0, current - 1))
    } catch (requestError) {
      setError(getErrorMessage(requestError, t('notificationError')))
    }
  }

  function handleNotificationClick(notification: NotificationRecord) {
    void handleMarkAsRead(notification)

    const href = getNotificationHref(notification)
    if (href) {
      router.push(href)
    }
  }

  async function handleMarkAllAsRead() {
    setIsMarkingAll(true)
    setError(null)

    try {
      await markAllNotificationsAsRead()
      setNotifications((current) =>
        current.map((item) => ({ ...item, isRead: true })),
      )
      setUnreadCount(0)
    } catch (requestError) {
      setError(getErrorMessage(requestError, t('notificationError')))
    } finally {
      setIsMarkingAll(false)
    }
  }

  function handleOpenChange(open: boolean) {
    setIsOpen(open)
    if (open) {
      setIsLoading(true)
      setError(null)
    }
  }

  function handleRetry() {
    setIsLoading(true)
    setError(null)
    setReloadKey((key) => key + 1)
  }

  const triggerLabel =
    unreadCount > 0
      ? t('notificationUnreadCount', { count: unreadCount })
      : t('notifications')

  function getNotificationCopy(notification: NotificationRecord) {
    switch (notification.type) {
      case 'emergency_accepted':
        return {
          title: t('notificationEmergencyAcceptedTitle'),
          message: t('notificationEmergencyAcceptedMessage', {
            donorName: notification.params.donorName ?? '',
            recipientName: notification.params.recipientName ?? '',
          }),
        }
      case 'emergency_rejected':
        return {
          title: t('notificationEmergencyRejectedTitle'),
          message: t('notificationEmergencyRejectedMessage', {
            donorName: notification.params.donorName ?? '',
            recipientName: notification.params.recipientName ?? '',
          }),
        }
      case 'normal_response':
        return {
          title: t('notificationNormalResponseTitle'),
          message: t('notificationNormalResponseMessage', {
            donorName: notification.params.donorName ?? '',
            recipientName: notification.params.recipientName ?? '',
          }),
        }
      case 'response_confirmed':
        return {
          title: t('notificationResponseConfirmedTitle'),
          message: t('notificationResponseConfirmedMessage', {
            recipientName: notification.params.recipientName ?? '',
          }),
        }
      default:
        return {
          title: notification.title,
          message: notification.message,
        }
    }
  }

  return (
    <DropdownMenu onOpenChange={handleOpenChange}>
      <DropdownMenuTrigger
        render={
          <Button
            type='button'
            variant='ghost'
            size='icon-sm'
            aria-label={triggerLabel}
            className='relative min-h-10 min-w-10 text-muted-foreground hover:text-foreground'
          />
        }
      >
        <Bell className='size-[18px]' aria-hidden='true' />
        {unreadCount > 0 && (
          <span
            aria-hidden='true'
            className='absolute -right-0.5 -top-0.5 flex min-h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold leading-none text-primary-foreground'
          >
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align='end'
        className='w-80 max-w-[calc(100vw_-_1rem)] p-3'
      >
        <DropdownMenuGroup>
          <div className='flex items-center justify-between gap-3 px-1 pb-2'>
            <DropdownMenuLabel className='p-0 text-sm font-semibold text-foreground'>
              {t('notifications')}
            </DropdownMenuLabel>
            {unreadCount > 0 && (
              <Button
                type='button'
                variant='ghost'
                size='sm'
                disabled={isMarkingAll}
                onClick={() => void handleMarkAllAsRead()}
                className='h-8 gap-1.5 px-2 text-xs'
              >
                <CheckCheck className='size-3.5' aria-hidden='true' />
                {t('notificationMarkAllRead')}
              </Button>
            )}
          </div>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />

        {isLoading ? (
          <p
            role='status'
            aria-live='polite'
            className='py-6 text-center text-sm text-muted-foreground'
          >
            {t('notificationLoading')}
          </p>
        ) : error ? (
          <div
            role='alert'
            className='flex flex-col items-center gap-3 py-6 text-center'
          >
            <p className='text-sm text-destructive'>{error}</p>
            <Button
              type='button'
              variant='outline'
              size='sm'
              onClick={handleRetry}
              className='gap-2'
            >
              <RefreshCw className='size-3.5' aria-hidden='true' />
              {t('notificationTryAgain')}
            </Button>
          </div>
        ) : notifications.length === 0 ? (
          <div className='py-6 text-center'>
            <p className='text-sm font-medium text-foreground'>
              {t('noNotificationsTitle')}
            </p>
            <p className='mt-1 text-xs text-muted-foreground'>
              {t('noNotificationsDescription')}
            </p>
          </div>
        ) : (
          <DropdownMenuGroup className='max-h-80 overflow-y-auto py-1'>
            {notifications.map((notification) => {
              const copy = getNotificationCopy(notification)

              return (
              <DropdownMenuItem
                key={notification.id}
                onClick={() => handleNotificationClick(notification)}
                className='items-start gap-3 rounded-lg px-2 py-2'
              >
                <span
                  aria-hidden='true'
                  className={
                    notification.isRead
                      ? 'mt-1.5 size-2 rounded-full bg-muted-foreground/30'
                      : 'mt-1.5 size-2 rounded-full bg-primary'
                  }
                />
                <span className='min-w-0 flex-1'>
                  <span className='block text-sm font-medium text-foreground'>
                    {copy.title}
                  </span>
                  <span className='mt-0.5 block text-xs leading-5 text-muted-foreground'>
                    {copy.message}
                  </span>
                  <span className='mt-1 flex items-center justify-between gap-2 text-[11px] text-muted-foreground'>
                    {notification.createdAt
                      ? formatDateTime(notification.createdAt, locale)
                      : null}
                    <span>
                      {notification.isRead
                        ? t('notificationRead')
                        : t('notificationUnread')}
                    </span>
                  </span>
                </span>
              </DropdownMenuItem>
              )
            })}
          </DropdownMenuGroup>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
