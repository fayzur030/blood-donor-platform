import bn from '../../messages/bn.json'
import en from '../../messages/en.json'
import {routing, type AppLocale} from './routing'

export type AppMessages = typeof en

declare module 'next-intl' {
  interface AppConfig {
    Locale: AppLocale
    Messages: AppMessages
  }
}

export const messagesByLocale = {
  en,
  bn,
} satisfies Record<AppLocale, AppMessages>

export function getMessagesForLocale(locale: AppLocale): AppMessages {
  return messagesByLocale[locale] ?? messagesByLocale[routing.defaultLocale]
}
