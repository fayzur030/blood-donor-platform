'use client'

import { useMemo, useRef, useState, type FormEvent, type ReactElement } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { CreditCard, LoaderCircle } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { FormFieldError } from '@/features/auth/components/form-field-error'
import {
  getFundingAmountSchema,
  MIN_FUNDING_AMOUNT,
} from '@/features/funding/schemas/funding.schema'
import {
  FundingApiError,
  createFundingCheckout,
} from '@/features/funding/services/funding'
import { formatBdt } from '@/i18n/format'
import { resolveAppLocale } from '@/i18n/locales'

interface FundingFormValues {
  amount: number
}

interface FundingCheckoutDialogProps {
  trigger: ReactElement
}

export function FundingCheckoutDialog({ trigger }: FundingCheckoutDialogProps) {
  const t = useTranslations('Funding.checkout')
  const locale = resolveAppLocale(useLocale())
  const [isOpen, setIsOpen] = useState(false)
  const [isRedirecting, setIsRedirecting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const submitStarted = useRef(false)
  const formattedMin = formatBdt(MIN_FUNDING_AMOUNT, locale, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })

  const fundingFormSchema = useMemo(
    () =>
      z.object({
        amount: getFundingAmountSchema({
          invalidAmount: t('validation.invalidAmount'),
          minAmount: t('validation.minAmount', { min: formattedMin }),
          decimalPlaces: t('validation.decimalPlaces'),
        }),
      }),
    [t, formattedMin]
  )

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FundingFormValues>({
    resolver: zodResolver(fundingFormSchema),
    defaultValues: { amount: MIN_FUNDING_AMOUNT },
  })

  const isBusy = isSubmitting || isRedirecting

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitStarted.current) return
    submitStarted.current = true
    setFormError(null)

    let checkoutStarted = false

    try {
      await handleSubmit(async (values) => {
        try {
          const checkout = await createFundingCheckout({ amount: values.amount })
          checkoutStarted = true
          setIsRedirecting(true)
          toast.success(t('redirectToast'))
          window.location.assign(checkout.checkoutUrl)
        } catch (requestError) {
          const message =
            requestError instanceof FundingApiError
              ? requestError.message
              : t('startError')
          setFormError(message)

          if (
            requestError instanceof FundingApiError &&
            requestError.fieldErrors?.amount
          ) {
            setError('amount', {
              type: 'server',
              message: requestError.fieldErrors.amount,
            })
          }

          toast.error(message)
        }
      })(event)
    } finally {
      if (!checkoutStarted) submitStarted.current = false
    }
  }

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!isBusy) {
          setIsOpen(open)
          if (open) setFormError(null)
        }
      }}
    >
      <DialogTrigger render={trigger} />
      <DialogContent
        className='max-h-[90dvh] overflow-y-auto sm:max-w-lg'
        showCloseButton={!isBusy}
      >
        <DialogHeader>
          <DialogTitle className='font-heading text-lg font-semibold'>{t('title')}</DialogTitle>
          <DialogDescription>
            {t('description')}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className='space-y-5' noValidate>
          <div className='space-y-2'>
            <Label htmlFor='funding-amount'>{t('amountLabel')}</Label>
            <div className='relative'>
              <span
                className='pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm font-medium text-muted-foreground'
                aria-hidden='true'
              >
                ৳
              </span>
              <Input
                id='funding-amount'
                type='number'
                inputMode='decimal'
                min={MIN_FUNDING_AMOUNT}
                step='0.01'
                placeholder='50.00'
                className='h-11 pl-8 text-base tabular-nums'
                aria-invalid={Boolean(errors.amount)}
                aria-describedby={
                  errors.amount
                    ? 'funding-amount-hint funding-amount-error'
                    : 'funding-amount-hint'
                }
                disabled={isBusy}
                required
                {...register('amount', { valueAsNumber: true })}
              />
            </div>
            <p id='funding-amount-hint' className='text-xs text-muted-foreground'>
              {t('amountHint', { min: formattedMin })}
            </p>
            <FormFieldError
              id='funding-amount-error'
              message={errors.amount?.message}
            />
          </div>

          {formError && (
            <p
              role='alert'
              className='rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive'
            >
              {formError}
            </p>
          )}

          <div className='flex justify-end border-t border-border/60 pt-4'>
            <Button
              type='submit'
              size='lg'
              className='h-10 gap-2 px-4'
              disabled={isBusy}
              aria-busy={isBusy}
            >
              {isBusy ? (
                <>
                  <LoaderCircle className='size-4 animate-spin' aria-hidden='true' />
                  {isRedirecting ? t('redirecting') : t('starting')}
                </>
              ) : (
                <>
                  <CreditCard className='size-4' aria-hidden='true' />
                  {t('continueButton')}
                </>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
