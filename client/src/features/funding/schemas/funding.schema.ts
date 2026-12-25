import { z } from 'zod'

export const MIN_FUNDING_AMOUNT = 50

export interface FundingAmountValidationMessages {
  invalidAmount: string
  minAmount: string
  decimalPlaces: string
}

const DEFAULT_MESSAGES: FundingAmountValidationMessages = {
  invalidAmount: 'Enter a valid funding amount.',
  minAmount: 'Funding amount must be at least ৳50.',
  decimalPlaces: 'Enter a valid BDT amount with up to 2 decimal places.',
}

export function getFundingAmountSchema(
  messages: FundingAmountValidationMessages = DEFAULT_MESSAGES
) {
  return z
    .number({ error: messages.invalidAmount })
    .finite(messages.invalidAmount)
    .min(MIN_FUNDING_AMOUNT, messages.minAmount)
    .refine(
      (amount) => Number(amount.toFixed(2)) === amount,
      { message: messages.decimalPlaces }
    )
    .refine(
      (amount) => Number.isSafeInteger(Math.round(amount * 100)),
      { message: messages.invalidAmount }
    )
}

export const fundingAmountSchema = getFundingAmountSchema()
