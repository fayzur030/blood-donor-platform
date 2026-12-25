import type {AppLocale} from './routing'

export const APP_TIME_ZONE = 'Asia/Dhaka'

const INVALID_DATE = '\u2014'

function toValidDate(value: Date | string | number): Date | null {
  const date = value instanceof Date ? value : new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

export function formatDate(
  value: Date | string | number,
  locale: AppLocale,
  options: Intl.DateTimeFormatOptions = {}
): string {
  const date = toValidDate(value)
  if (!date) return INVALID_DATE

  return new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    ...options,
    timeZone: APP_TIME_ZONE,
  }).format(date)
}

export function formatTime(
  value: Date | string | number,
  locale: AppLocale,
  options: Intl.DateTimeFormatOptions = {}
): string {
  const date = toValidDate(value)
  if (!date) return INVALID_DATE

  return new Intl.DateTimeFormat(locale, {
    hour: 'numeric',
    minute: '2-digit',
    ...options,
    timeZone: APP_TIME_ZONE,
  }).format(date)
}

export function formatDateTime(
  value: Date | string | number,
  locale: AppLocale,
  options: Intl.DateTimeFormatOptions = {}
): string {
  const date = toValidDate(value)
  if (!date) return INVALID_DATE

  return new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    ...options,
    timeZone: APP_TIME_ZONE,
  }).format(date)
}

export function formatClockTime(value: string, locale: AppLocale): string {
  const trimmed = value.trim()
  const match = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(trimmed)

  if (!match) return trimmed

  const hours = Number(match[1])
  const minutes = Number(match[2])

  if (hours > 23 || minutes > 59) return trimmed

  // Anchor the wall-clock time in Dhaka so formatting keeps the same hour.
  const date = new Date(Date.UTC(2026, 0, 1, hours - 6, minutes))
  return formatTime(date, locale)
}

export function formatNumber(
  value: number,
  locale: AppLocale,
  options: Intl.NumberFormatOptions = {}
): string {
  return new Intl.NumberFormat(locale, options).format(value)
}

export function formatBdt(
  value: number,
  locale: AppLocale,
  options: Intl.NumberFormatOptions = {}
): string {
  return new Intl.NumberFormat(locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
    ...options,
    style: 'currency',
    currency: 'BDT',
    currencyDisplay: 'narrowSymbol',
  }).format(value)
}
