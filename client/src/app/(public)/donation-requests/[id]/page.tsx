'use client'

import { useParams } from 'next/navigation'

import { DonationRequestDetails } from '@/features/donations/components/donation-request-details'

export default function DonationRequestDetailsPage() {
  const params = useParams<{ id: string }>()
  const donationId = typeof params?.id === 'string' ? params.id : ''

  return <DonationRequestDetails donationId={donationId} />
}
