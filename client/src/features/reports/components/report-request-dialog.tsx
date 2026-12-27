'use client'

import { useState, type FormEvent } from 'react'
import { useTranslations } from 'next-intl'
import { toast } from 'sonner'
import { AlertCircle, LoaderCircle } from 'lucide-react'

import { Button } from '@/components/ui/button'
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
import {
  ReportApiError,
  submitReport,
} from '@/features/admin/services/reports'
import type { ReportReason } from '@/types/report'

const REASONS: ReportReason[] = [
  'spam',
  'inaccurate_information',
  'inappropriate_behavior',
  'other',
]

export function ReportRequestDialog({
  open,
  onOpenChange,
  targetId,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  targetId: string
}) {
  const t = useTranslations('Reports.dialog')
  const [reason, setReason] = useState<ReportReason | ''>('')
  const [details, setDetails] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  function closeDialog(nextOpen: boolean) {
    if (isSubmitting) return
    if (!nextOpen) {
      setReason('')
      setDetails('')
      setError(null)
    }
    onOpenChange(nextOpen)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!reason || isSubmitting) return

    setIsSubmitting(true)
    setError(null)

    try {
      await submitReport({
        targetType: 'donation_request',
        targetId,
        reason,
        ...(details.trim() ? { details: details.trim() } : {}),
      })
      toast.success(t('success'))
      closeDialog(false)
    } catch (submitError) {
      const message =
        submitError instanceof ReportApiError
          ? submitError.message
          : t('errorFallback')
      setError(message)
      toast.error(message)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={closeDialog}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('title')}</DialogTitle>
          <DialogDescription>{t('description')}</DialogDescription>
        </DialogHeader>

        <form onSubmit={(event) => void handleSubmit(event)} className='space-y-4'>
          <div className='space-y-2'>
            <Label htmlFor='report-reason'>{t('reasonLabel')}</Label>
            <Select
              value={reason}
              onValueChange={(value) => setReason(value as ReportReason)}
              disabled={isSubmitting}
            >
              <SelectTrigger id='report-reason' className='min-h-11'>
                <SelectValue placeholder={t('reasonPlaceholder')} />
              </SelectTrigger>
              <SelectContent>
                {REASONS.map((item) => (
                  <SelectItem key={item} value={item}>
                    {t(`reasons.${item}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className='space-y-2'>
            <Label htmlFor='report-details'>{t('detailsLabel')}</Label>
            <textarea
              id='report-details'
              value={details}
              onChange={(event) => setDetails(event.target.value)}
              maxLength={1000}
              rows={4}
              disabled={isSubmitting}
              placeholder={t('detailsPlaceholder')}
              className='flex min-h-24 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60'
            />
            <p className='text-xs text-muted-foreground'>
              {t('detailsHint')}
            </p>
          </div>

          {error && (
            <div
              role='alert'
              className='flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive'
            >
              <AlertCircle className='mt-0.5 size-4 shrink-0' aria-hidden='true' />
              <span>{error}</span>
            </div>
          )}

          <DialogFooter>
            <Button
              type='button'
              variant='outline'
              disabled={isSubmitting}
              onClick={() => closeDialog(false)}
            >
              {t('cancel')}
            </Button>
            <Button type='submit' disabled={!reason || isSubmitting}>
              {isSubmitting ? (
                <LoaderCircle className='size-4 animate-spin' aria-hidden='true' />
              ) : null}
              {t('submit')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
