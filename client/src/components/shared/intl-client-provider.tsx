'use client'

import { NextIntlClientProvider } from 'next-intl'
import type { ComponentProps } from 'react'

/**
 * Client-side intl provider used by routes rendered outside the locale layout
 * (such as the global not-found page). Importing this wrapper avoids resolving
 * next-intl's server provider, which depends on the locale request context.
 */
export function ClientIntlProvider(
  props: ComponentProps<typeof NextIntlClientProvider>
) {
  return <NextIntlClientProvider {...props} />
}
