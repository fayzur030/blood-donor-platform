import { z } from 'zod'

export const MIN_FUNDING_AMOUNT = 50

export const fundingAmountSchema = z
  .number({ error: 'Enter a valid funding amount.' })
  .finite('Enter a valid funding amount.')
  .min(MIN_FUNDING_AMOUNT, 'Funding amount must be at least ৳50.')
  .refine(
    (amount) => Number(amount.toFixed(2)) === amount,
    { message: 'Enter a valid BDT amount with up to 2 decimal places.' }
  )
  .refine(
    (amount) => Number.isSafeInteger(Math.round(amount * 100)),
    { message: 'Enter a valid funding amount.' }
  )
