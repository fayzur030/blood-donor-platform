import type {
  DonationRequestApiStatus,
  DonationRequestStatus,
} from '@/types/donation'

export const DISPLAY_TO_API_STATUS: Record<
  DonationRequestStatus,
  DonationRequestApiStatus
> = {
  Pending: 'pending',
  inprogress: 'inprogress',
  Done: 'done',
  Canceled: 'canceled',
}

export const API_TO_DISPLAY_STATUS: Record<
  DonationRequestApiStatus,
  DonationRequestStatus
> = {
  pending: 'Pending',
  inprogress: 'inprogress',
  done: 'Done',
  canceled: 'Canceled',
}
