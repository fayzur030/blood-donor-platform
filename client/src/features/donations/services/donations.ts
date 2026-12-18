import { API_BASE_URL } from '@/config/env'

export interface CreateDonationRequestInput {
  recipientName: string
  bloodGroup: string
  district: string
  upazila: string
  hospitalName: string
  fullAddress: string
  donationDate: string
  donationTime: string
  requestMessage: string
}

interface ApiResponse<T> {
  success: boolean
  message?: string
  errors?: Record<string, string>
  data?: T
}

export class DonationRequestApiError extends Error {
  constructor(
    message: string,
    readonly statusCode: number,
    readonly fieldErrors?: Record<string, string>,
  ) {
    super(message)
    this.name = 'DonationRequestApiError'
  }
}

export async function createDonationRequest(
  input: CreateDonationRequestInput,
): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/donations`, {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(input),
  })

  const result = (await response
    .json()
    .catch(() => null)) as ApiResponse<unknown> | null

  if (!response.ok || !result?.success) {
    throw new DonationRequestApiError(
      result?.message ?? 'The donation request could not be created.',
      response.status,
      result?.errors,
    )
  }
}
