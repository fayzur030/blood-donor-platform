import { describe, expect, it } from 'vitest'

import {
  APP_TIME_ZONE,
  formatBdt,
  formatClockTime,
  formatDate,
  formatDateTime,
  formatNumber,
  formatTime,
} from './format'

const sampleDate = '2026-01-15T20:30:00.000Z'

describe('locale-aware formatting', () => {
  it('uses the Asia/Dhaka time zone', () => {
    expect(APP_TIME_ZONE).toBe('Asia/Dhaka')
  })

  it('formats dates using the Dhaka calendar day', () => {
    expect(formatDate(sampleDate, 'en')).toBe('Jan 16, 2026')
    expect(formatDate(sampleDate, 'bn')).toBe('১৬ জানু, ২০২৬')
  })

  it('formats times in the Dhaka time zone', () => {
    expect(formatTime(sampleDate, 'en')).toBe('2:30 AM')
    expect(formatTime(sampleDate, 'bn')).toMatch(/^২:৩০/)
  })

  it('formats date and time together', () => {
    expect(formatDateTime(sampleDate, 'en')).toBe('Jan 16, 2026, 2:30 AM')
    expect(formatDateTime(sampleDate, 'bn')).toMatch(/^১৬ জানু, ২০২৬, ২:৩০/)
  })

  it('returns an invalid-date fallback for empty or malformed dates', () => {
    expect(formatDate('not-a-date', 'en')).toBe('\u2014')
    expect(formatTime('', 'bn')).toBe('\u2014')
    expect(formatDateTime('invalid', 'en')).toBe('\u2014')
  })

  it('formats wall-clock times for English and Bengali locales', () => {
    expect(formatClockTime('14:30', 'en')).toBe('2:30 PM')
    expect(formatClockTime('09:05:00', 'bn')).toMatch(/^৯:০৫/)
    expect(formatClockTime('23:59', 'en')).toBe('11:59 PM')
    expect(formatClockTime('not-a-time', 'en')).toBe('not-a-time')
    expect(formatClockTime('25:00', 'en')).toBe('25:00')
  })

  it('formats numbers for English and Bengali locales', () => {
    expect(formatNumber(1234567.89, 'en')).toBe('1,234,567.89')
    expect(formatNumber(1234567.89, 'bn')).toBe('১২,৩৪,৫৬৭.৮৯')
    expect(
      formatNumber(0.256, 'en', {
        style: 'percent',
        maximumFractionDigits: 1,
      })
    ).toBe('25.6%')
  })

  it('formats BDT currency with the taka symbol', () => {
    expect(formatBdt(12345.5, 'en')).toBe('৳12,345.50')
    expect(formatBdt(12345.5, 'bn')).toBe('১২,৩৪৫.৫০৳')
    expect(formatBdt(0, 'en')).toBe('৳0.00')
  })
})
