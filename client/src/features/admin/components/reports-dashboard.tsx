'use client'

import { useEffect, useState } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { AlertCircle, Eye, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  getAdminReports,
  ReportApiError,
  updateReportStatus,
} from '@/features/admin/services/reports'
import { formatDateTime, formatNumber } from '@/i18n/format'
import { cn } from '@/lib/utils'
import type { Pagination } from '@/types/api'
import type {
  AdminReport,
  AdminReportsQuery,
  ReportStatus,
  ReportTargetType,
} from '@/types/report'

const STATUSES: ReportStatus[] = [
  'pending',
  'reviewed',
  'resolved',
  'dismissed',
]
const TARGET_TYPES: ReportTargetType[] = [
  'donor_profile',
  'donation_request',
]

const ALLOWED_NEXT_STATUS: Record<ReportStatus, ReportStatus[]> = {
  pending: ['reviewed', 'resolved', 'dismissed'],
  reviewed: ['resolved', 'dismissed'],
  resolved: ['reviewed'],
  dismissed: ['reviewed'],
}

const STATUS_CLASSES: Record<ReportStatus, string> = {
  pending:
    'border-status-pending-border bg-status-pending-bg text-status-pending-fg',
  reviewed:
    'border-status-inprogress-border bg-status-inprogress-bg text-status-inprogress-fg',
  resolved: 'border-status-done-border bg-status-done-bg text-status-done-fg',
  dismissed:
    'border-status-canceled-border bg-status-canceled-bg text-status-canceled-fg',
}

export function ReportsDashboard() {
  const locale = useLocale()
  const t = useTranslations('Reports.admin')
  const tStatus = useTranslations('Reports.status')
  const tTarget = useTranslations('Reports.targetTypes')
  const tReasons = useTranslations('Reports.reasons')
  const [status, setStatus] = useState<ReportStatus | ''>('')
  const [targetType, setTargetType] = useState<ReportTargetType | ''>('')
  const [page, setPage] = useState(1)
  const [reloadKey, setReloadKey] = useState(0)
  const [reports, setReports] = useState<AdminReport[]>([])
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  })
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedReport, setSelectedReport] = useState<AdminReport | null>(null)
  const [nextStatus, setNextStatus] = useState<ReportStatus | ''>('')
  const [isUpdating, setIsUpdating] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    let isActive = true

    const query: AdminReportsQuery = {
      page,
      limit: pagination.limit,
      ...(status ? { status } : {}),
      ...(targetType ? { targetType } : {}),
    }

    getAdminReports(query, controller.signal)
      .then((result) => {
        if (!isActive) return
        setReports(result.reports)
        setPagination(result.pagination)
      })
      .catch((reportError: unknown) => {
        if (
          !isActive ||
          (reportError instanceof DOMException &&
            reportError.name === 'AbortError')
        ) {
          return
        }
        setError(
          reportError instanceof ReportApiError
            ? reportError.message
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
  }, [page, pagination.limit, reloadKey, status, targetType, t])

  function reload() {
    setIsLoading(true)
    setError(null)
    setReloadKey((key) => key + 1)
  }

  function openDetails(report: AdminReport) {
    setSelectedReport(report)
    setNextStatus('')
  }

  async function handleStatusUpdate() {
    if (!selectedReport || !nextStatus || isUpdating) return

    setIsUpdating(true)
    try {
      await updateReportStatus(selectedReport.id, nextStatus)
      toast.success(t('details.updateSuccess'))
      setSelectedReport(null)
      reload()
    } catch (updateError) {
      toast.error(
        updateError instanceof ReportApiError
          ? updateError.message
          : t('details.updateError')
      )
    } finally {
      setIsUpdating(false)
    }
  }

  const startItem =
    pagination.total === 0 ? 0 : (pagination.page - 1) * pagination.limit + 1
  const endItem = Math.min(pagination.page * pagination.limit, pagination.total)

  return (
    <div className='mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8'>
      <div className='flex flex-wrap items-center justify-between gap-4'>
        <div>
          <h1 className='font-heading text-2xl font-semibold tracking-tight text-foreground'>
            {t('title')}
          </h1>
          <p className='mt-1 text-body-sm text-muted-foreground'>
            {t('description')}
          </p>
        </div>
        <Button
          type='button'
          variant='outline'
          size='sm'
          onClick={reload}
          disabled={isLoading}
          className='gap-2'
        >
          <RefreshCw className='size-3.5' aria-hidden='true' />
          {t('refresh')}
        </Button>
      </div>

      <div className='mt-6 grid gap-3 sm:grid-cols-2'>
        <div className='space-y-2'>
          <Label htmlFor='report-status-filter'>{t('filters.status')}</Label>
          <Select
            value={status}
            onValueChange={(value) => {
              setStatus(value as ReportStatus | '')
              setPage(1)
              setIsLoading(true)
            }}
            disabled={isLoading}
          >
            <SelectTrigger id='report-status-filter' className='min-h-11'>
              <SelectValue placeholder={t('filters.allStatuses')} />
            </SelectTrigger>
            <SelectContent>
              {STATUSES.map((item) => (
                <SelectItem key={item} value={item}>
                  {tStatus(item)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className='space-y-2'>
          <Label htmlFor='report-target-filter'>{t('filters.targetType')}</Label>
          <Select
            value={targetType}
            onValueChange={(value) => {
              setTargetType(value as ReportTargetType | '')
              setPage(1)
              setIsLoading(true)
            }}
            disabled={isLoading}
          >
            <SelectTrigger id='report-target-filter' className='min-h-11'>
              <SelectValue placeholder={t('filters.allTargetTypes')} />
            </SelectTrigger>
            <SelectContent>
              {TARGET_TYPES.map((item) => (
                <SelectItem key={item} value={item}>
                  {tTarget(item)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <Card className='mt-6 border-border/80'>
        <CardContent className='p-0'>
          {isLoading ? (
            <div className='space-y-3 p-5' role='status' aria-live='polite'>
              {[0, 1, 2, 3].map((item) => (
                <Skeleton key={item} className='h-12 w-full' />
              ))}
            </div>
          ) : error ? (
            <div
              role='alert'
              className='m-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive'
            >
              <span className='inline-flex items-center gap-2'>
                <AlertCircle className='size-4' aria-hidden='true' />
                {error}
              </span>
              <Button type='button' variant='outline' size='sm' onClick={reload}>
                {t('tryAgain')}
              </Button>
            </div>
          ) : reports.length === 0 ? (
            <div className='p-10 text-center'>
              <p className='font-medium text-foreground'>{t('emptyTitle')}</p>
              <p className='mt-1 text-sm text-muted-foreground'>
                {t('emptyDescription')}
              </p>
            </div>
          ) : (
            <div className='overflow-x-auto'>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t('table.reporter')}</TableHead>
                    <TableHead>{t('table.target')}</TableHead>
                    <TableHead>{t('table.reason')}</TableHead>
                    <TableHead>{t('table.status')}</TableHead>
                    <TableHead>{t('table.createdAt')}</TableHead>
                    <TableHead className='text-right'>{t('table.actions')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {reports.map((report) => (
                    <TableRow key={report.id}>
                      <TableCell>
                        <p className='font-medium text-foreground'>
                          {report.reporter.name || t('unknownUser')}
                        </p>
                        <p className='text-xs text-muted-foreground'>
                          {report.reporter.email}
                        </p>
                      </TableCell>
                      <TableCell>
                        <p className='text-sm text-foreground'>
                          {tTarget(report.targetType)}
                        </p>
                        <p className='max-w-40 truncate text-xs text-muted-foreground'>
                          {report.targetId}
                        </p>
                      </TableCell>
                      <TableCell className='text-sm text-foreground'>
                        {tReasons(report.reason)}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant='outline'
                          className={cn('rounded-full', STATUS_CLASSES[report.status])}
                        >
                          {tStatus(report.status)}
                        </Badge>
                      </TableCell>
                      <TableCell className='text-xs text-muted-foreground tabular-nums'>
                        {report.createdAt
                          ? formatDateTime(report.createdAt, locale)
                          : '—'}
                      </TableCell>
                      <TableCell className='text-right'>
                        <Button
                          type='button'
                          variant='ghost'
                          size='sm'
                          onClick={() => openDetails(report)}
                          className='gap-1.5'
                        >
                          <Eye className='size-3.5' aria-hidden='true' />
                          {t('table.view')}
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {pagination.total > 0 && (
        <nav
          aria-label={t('pagination.ariaLabel')}
          className='mt-5 flex flex-col items-center justify-between gap-3 border-t border-border/60 pt-4 sm:flex-row'
        >
          <p className='text-xs text-muted-foreground tabular-nums'>
            {t(
              pagination.total === 1
                ? 'pagination.showingOne'
                : 'pagination.showingOther',
              {
                start: formatNumber(startItem, locale),
                end: formatNumber(endItem, locale),
                total: formatNumber(pagination.total, locale),
              }
            )}
          </p>
          <div className='flex items-center gap-2'>
            <Button
              type='button'
              variant='outline'
              size='sm'
              disabled={page <= 1 || isLoading}
              onClick={() => {
                setIsLoading(true)
                setPage(page - 1)
              }}
            >
              {t('pagination.previous')}
            </Button>
            <span className='min-w-20 text-center text-xs font-medium text-muted-foreground tabular-nums'>
              {t('pagination.pageOf', {
                page: formatNumber(pagination.page, locale),
                totalPages: formatNumber(pagination.totalPages, locale),
              })}
            </span>
            <Button
              type='button'
              variant='outline'
              size='sm'
              disabled={page >= pagination.totalPages || isLoading}
              onClick={() => {
                setIsLoading(true)
                setPage(page + 1)
              }}
            >
              {t('pagination.next')}
            </Button>
          </div>
        </nav>
      )}

      <Dialog
        open={selectedReport !== null}
        onOpenChange={(open) => {
          if (!open && !isUpdating) setSelectedReport(null)
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('details.title')}</DialogTitle>
            <DialogDescription>{t('details.description')}</DialogDescription>
          </DialogHeader>

          {selectedReport && (
            <div className='space-y-4'>
              <dl className='grid gap-3 rounded-xl border border-border/70 bg-muted/25 p-4 text-sm'>
                <div>
                  <dt className='text-xs font-medium text-muted-foreground'>
                    {t('details.reporter')}
                  </dt>
                  <dd className='mt-1 text-foreground'>
                    {selectedReport.reporter.name} ({selectedReport.reporter.email})
                  </dd>
                </div>
                <div>
                  <dt className='text-xs font-medium text-muted-foreground'>
                    {t('details.targetId')}
                  </dt>
                  <dd className='mt-1 break-all text-foreground'>
                    {selectedReport.targetId}
                  </dd>
                </div>
                <div>
                  <dt className='text-xs font-medium text-muted-foreground'>
                    {t('details.reason')}
                  </dt>
                  <dd className='mt-1 text-foreground'>
                    {tReasons(selectedReport.reason)}
                  </dd>
                </div>
                <div>
                  <dt className='text-xs font-medium text-muted-foreground'>
                    {t('details.details')}
                  </dt>
                  <dd className='mt-1 whitespace-pre-line text-foreground'>
                    {selectedReport.details ?? t('details.noDetails')}
                  </dd>
                </div>
              </dl>

              <div className='space-y-2'>
                <Label htmlFor='report-next-status'>{t('details.newStatus')}</Label>
                <Select
                  value={nextStatus}
                  onValueChange={(value) => setNextStatus(value as ReportStatus)}
                  disabled={isUpdating}
                >
                  <SelectTrigger id='report-next-status' className='min-h-11'>
                    <SelectValue placeholder={t('details.selectStatus')} />
                  </SelectTrigger>
                  <SelectContent>
                    {ALLOWED_NEXT_STATUS[selectedReport.status].map((item) => (
                      <SelectItem key={item} value={item}>
                        {tStatus(item)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button
              type='button'
              variant='outline'
              disabled={isUpdating}
              onClick={() => setSelectedReport(null)}
            >
              {t('details.close')}
            </Button>
            <Button
              type='button'
              disabled={!nextStatus || isUpdating}
              onClick={() => void handleStatusUpdate()}
            >
              {isUpdating ? t('details.updating') : t('details.update')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
