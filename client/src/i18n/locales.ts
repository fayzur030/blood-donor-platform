import {routing, type AppLocale} from './routing'

export type LocaleOption = {
  value: AppLocale
  label: string
  code: string
}

/**
 * Native language names stay recognizable regardless of the active locale,
 * while the two-letter code gives a compact label for tight layouts.
 */
export const APP_LOCALES: readonly LocaleOption[] = [
  {value: 'en', label: 'English', code: 'EN'},
  {value: 'bn', label: 'বাংলা', code: 'BN'},
]

export function isAppLocale(value: unknown): value is AppLocale {
  return (
    typeof value === 'string' &&
    routing.locales.includes(value as AppLocale)
  )
}

export function resolveAppLocale(value: string | null | undefined): AppLocale {
  return isAppLocale(value) ? value : routing.defaultLocale
}

export function getLocaleOption(locale: AppLocale): LocaleOption {
  return APP_LOCALES.find((option) => option.value === locale) ?? APP_LOCALES[0]
}
