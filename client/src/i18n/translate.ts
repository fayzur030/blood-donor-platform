import {createTranslator} from 'next-intl'

import {messagesByLocale} from './messages'
import type {AppLocale} from './routing'

/**
 * Creates a typed next-intl translator for plain TypeScript code that runs
 * outside React components. Inside components, use `useTranslations` or
 * `getTranslations` from next-intl as usual.
 */
export function createAppTranslator(locale: AppLocale) {
  return createTranslator({
    locale,
    messages: messagesByLocale[locale],
  })
}
